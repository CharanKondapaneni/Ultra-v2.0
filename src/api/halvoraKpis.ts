/**
 * Halvora Energy KPI response (POST /api/kpis).
 *
 * For Halvora Energy the backend sends the KPI tiles to the Insights Server, which runs each
 * KPI's queries and ML models (anomaly and proactive outlook) and fills one card per tile.
 * insights-api passes the result on as is: `{ "kpis": { ...component, cards: [...] } }`,
 * not the usual ApiResponse envelope. Errors come back with their HTTP status.
 *
 * `toKpiCarouselData` turns the cards into the shared KPI tile (CapmKpiCarousel), so the
 * Halvora pages show KPIs the same way as every other client.
 */

import type { CapmKpiCarouselData, KpiStat } from '@/components/CapmKpiCarousel'

export interface HalvoraKpiTrend {
  direction: 'up' | 'down' | 'flat' | string
  /** Change against the previous reading, already signed, e.g. "+3", "-2.09". */
  delta: string
  /** true: the move is good; false: the move is bad; null: no judgement (e.g. flat). */
  good: boolean | null
}

export interface HalvoraKpiAnomaly {
  unusual: boolean
  score: number
  unusualInWindow: number
}

export interface HalvoraKpiOutlook {
  /** e.g. "breached now", "likely", "unlikely". */
  status: string
  breachProbability: number | null
  horizonHours: number
  atRisk: boolean
}

export interface HalvoraKpiCard {
  id: string
  label: string
  description: string
  value: number
  unit: string
  total: number | null
  target: number | null
  icon: string
  iconTone: string
  detail: string | null
  chipText: string | null
  trend: HalvoraKpiTrend
  anomaly: HalvoraKpiAnomaly
  outlook: HalvoraKpiOutlook
}

export interface HalvoraKpisComponent {
  id: string
  variant: string | null
  title: string | null
  description: string
  cards: HalvoraKpiCard[]
}

export interface HalvoraKpisResponse {
  kpis?: HalvoraKpisComponent
}

// ── Mapping onto the shared KPI tile ───────────────────────────────────────────

const formatNumber = (n: number) =>
  n.toLocaleString('en-US', { maximumFractionDigits: 2 })

/** Headline figure: "95.29%", "3,180", or "3 of 22" when the card has a total. */
function formatValue(card: HalvoraKpiCard): string {
  if (card.unit === '%') return `${formatNumber(card.value)}%`
  if (card.total != null) return `${formatNumber(card.value)} of ${formatNumber(card.total)}`
  return formatNumber(card.value)
}

/** The line under the label: the change, the models' outlook and anomaly flag, or "Steady". */
function formatStatus(card: HalvoraKpiCard): string {
  const parts: string[] = []
  if (card.trend?.direction && card.trend.direction !== 'flat' && card.trend.delta) {
    parts.push(card.unit === '%' ? `${card.trend.delta} pts` : card.trend.delta)
  }
  const status = card.outlook?.status?.toLowerCase()
  if (status === 'breached now') parts.push('Breached now')
  else if (status === 'likely') parts.push(`Likely breach in ${formatNumber(card.outlook.horizonHours)} h`)
  if (card.anomaly?.unusual) parts.push('Unusual')
  return parts.length > 0 ? parts.join(' · ') : 'Steady'
}

export function toKpiStat(card: HalvoraKpiCard): KpiStat {
  return {
    id: card.id,
    icon: card.icon,
    iconTone: card.iconTone,
    value: formatValue(card),
    label: card.label,
    trend: formatStatus(card),
    // green when the move is good, or nothing is at risk or unusual; amber otherwise
    positive: card.trend?.good === true || (!card.outlook?.atRisk && !card.anomaly?.unusual),
    chipText: card.chipText,
  }
}

/** The carousel data for a Halvora KPI response, or null when it has no cards. */
export function toKpiCarouselData(res: HalvoraKpisResponse | null | undefined): CapmKpiCarouselData | null {
  const cards = res?.kpis?.cards
  if (!Array.isArray(cards) || cards.length === 0) return null
  return { kpis: cards.map(toKpiStat) }
}
