/**
 * Halvora Energy priority signals response (POST /api/signals).
 *
 * For Halvora Energy the backend sends the signal definitions to the Insights Server, which runs
 * their KPIs and ML models and fills one card per issue that needs attention. insights-api passes
 * the result on as is: `{ "priority_signals": { ...component, cards: [...] } }`, not the usual
 * ApiResponse envelope. Errors come back with their HTTP status.
 *
 * `toInsightSignals` turns the cards into the shared signal card (InsightMiniCard), so the
 * Halvora pages show priority signals the same way as every other client.
 */

import type { InsightSignal } from '@/components/InsightMiniCard'
import type { HalvoraKpiAnomaly, HalvoraKpiOutlook } from './halvoraKpis'

export interface HalvoraSignalCard {
  id: string
  /** The one-sentence headline, e.g. "3 risky jobs have no fast safety signal". */
  label: string
  description: string
  severity: 'critical' | 'warning' | 'info' | string
  icon: string
  iconTone: string
  value: number
  unit: string | null
  total: number | null
  /** The supporting line under the headline, e.g. "19 of 22 jobs have the signal". */
  detail: string | null
  confidenceScore: number | null
  chipText: string | null
  anomaly: HalvoraKpiAnomaly | null
  outlook: HalvoraKpiOutlook | null
}

export interface HalvoraSignalsComponent {
  id: string
  variant: string | null
  title: string | null
  description: string
  /** How the cards are ordered; "severity" means most severe first. */
  sortBy: string | null
  cards: HalvoraSignalCard[]
}

export interface HalvoraSignalsResponse {
  priority_signals?: HalvoraSignalsComponent
}

// ── Mapping onto the shared signal card ────────────────────────────────────────

const SEVERITY_RANK: Record<string, number> = { critical: 0, warning: 1, info: 2 }

const rank = (severity: string) => SEVERITY_RANK[severity?.toLowerCase()] ?? 3

const formatNumber = (n: number) =>
  n.toLocaleString('en-US', { maximumFractionDigits: 2 })

/** The line under the headline: the card's detail, else "x of y", else empty. */
function supportingLine(card: HalvoraSignalCard): string | undefined {
  if (card.detail) return card.detail
  if (card.total != null) return `${formatNumber(card.value)} of ${formatNumber(card.total)}`
  return undefined
}

export function toInsightSignal(card: HalvoraSignalCard): InsightSignal {
  return {
    id: card.id,
    title: card.label,
    severity: card.severity,
    // badgeLabel left out: the card shows "Critical" / "Warning" / "Info" from the severity
    metric_text: supportingLine(card),
    // no score from the models: the card hides the percentage
    confidence: card.confidenceScore != null ? { score: card.confidenceScore } : undefined,
    chipText: card.chipText ?? undefined,
  }
}

/** The signal cards for a Halvora signals response, most severe first; empty when there are none. */
export function toInsightSignals(res: HalvoraSignalsResponse | null | undefined): InsightSignal[] {
  const component = res?.priority_signals
  const cards = component?.cards
  if (!Array.isArray(cards) || cards.length === 0) return []
  const ordered = component?.sortBy === 'severity'
    ? [...cards].sort((a, b) => rank(a.severity) - rank(b.severity))  // stable: keeps server order within a severity
    : cards
  return ordered.map(toInsightSignal)
}
