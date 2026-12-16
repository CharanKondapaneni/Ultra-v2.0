/**
 * Halvora Energy Ask (POST /api/ask).
 *
 * Request body (forwarded by insights-api to the Insights Server's POST /v1/ask):
 *   { query, conversation_history, genui_component: [ ...component objects to fill... ] }
 * When genui_component is empty, insights-api sends its static defaults instead.
 *
 * Response: the Insights Server's filled GenUI components only, keyed by component id, e.g.
 *   { "ai_summary": {...}, "site_situation_map": {...}, "source_chips": {...}, "suggested_questions": {...} }
 * — not the ApiResponse envelope, and with no ai_message. Errors come back with their HTTP status.
 *
 * The opening briefing: ChatInterface asks for 'greeting' when the page opens. For Halvora that
 * call sends BRIEFING_QUERY with BRIEFING_GENUI_COMPONENTS, and `toAskResponse` turns the filled
 * components back into the ApiResponse ChatInterface reads (ai_message, suggested_chips, sources).
 */

import type { ApiResponse } from './types'

// ── Request ──────────────────────────────────────────────────────────────────

export interface HalvoraAskRequest {
  query: string
  conversation_history: unknown[]
  genui_component: Record<string, unknown>[]
}

/** What ChatInterface sends when the page opens; replaced by the briefing request below. */
export const GREETING_QUERY = 'greeting'

export const BRIEFING_QUERY = 'Good morning briefing: what needs my attention on site right now?'

/**
 * The components the Insights Server fills for the opening briefing, sent exactly as agreed:
 * each field holds its expected type ("String | null", …) and each component its description.
 */
export const BRIEFING_GENUI_COMPONENTS: Record<string, unknown>[] = [
  {
    id: 'ai_summary',
    variant: 'String | null',
    title: 'String | null',
    description: 'An AI summary that answers the question, made of one or more sections, each with an optional bold heading, its text and an optional numbered list of points. Each point has a bold main part and a lighter detail after it, numbered by its position in the list. Optional capabilities under it name the AI capability that produced the answer, and optional thumbs-up and thumbs-down buttons collect feedback. Clicking a capability shows its explanation.',
    sections: [
      {
        id: 'String | null',
        heading: 'String | null',
        text: 'String | null',
        items: [
          { id: 'String | null', label: 'String | null', detail: 'String | null' },
        ],
      },
    ],
    feedbackEnabled: 'Boolean | null',
    capabilities: [
      { id: 'String | null', label: 'String | null', description: 'String | null', icon: 'String | null' },
    ],
  },
  {
    id: 'site_situation_map',
    variant: 'String | null',
    title: 'String | null',
    description: "An optional heading written for this answer, then a plan of a site with its zones drawn as boxes, and beside it a numbered list of issues, shown in the order given. The site gives the plan's real width, height and unit, and every position and size in the component uses that same unit, measured from the site's top-left corner. A zone is a box placed by its top-left corner and sized by width and height. Each issue can name the zone it belongs to. Shapes are listed separately and each one names the issue it belongs to; a shape with no issue is background and cannot be clicked. A rectangle or pill shape is placed by its top-left corner and sized by width and height; a circle is placed by its centre and sized by a radius; a polygon is given by its corners in order and a line by the points along its path. Fields that do not apply to a shape are null or left out. A shape's category is what it represents, which the frontend turns into its look; a shape without a category takes its issue's severity colour. The badge with the issue's serial number sits at the top-right of the issue's first shape. A summary line sits under the plan and list. A variant can show only the plan or only the list. Zones cannot be clicked; clicking an issue line or one of its shapes asks the issue's follow-up question.",
    heading: 'String | null',
    summary: 'String | null',
    site: {
      id: 'String | null',
      label: 'String | null',
      width: 'Number | null',
      height: 'Number | null',
      unit: 'm | ft | px | percent | null',
    },
    zones: [
      {
        id: 'String | null',
        label: 'String | null',
        positionX: 'Number | null',
        positionY: 'Number | null',
        width: 'Number | null',
        height: 'Number | null',
      },
    ],
    issues: [
      {
        id: 'String | null',
        label: 'String | null',
        severity: 'critical | warning | info | null',
        chipText: 'String | null',
        serialNumber: 'Number | null',
        zoneId: 'String | null',
      },
    ],
    shapes: [
      {
        id: 'String | null',
        issueId: 'String | null',
        shape: 'rect | circle | pill | polygon | line | null',
        positionX: 'Number | null',
        positionY: 'Number | null',
        width: 'Number | null',
        height: 'Number | null',
        radius: 'Number | null',
        vertices: [
          { positionX: 'Number | null', positionY: 'Number | null' },
        ],
        category: 'affected_area | hazard_area | boundary | route | equipment | asset | vehicle | sensor | person | flagged_person | null',
      },
    ],
  },
  {
    id: 'source_chips',
    variant: 'String | null',
    title: 'String | null',
    description: "A row of small pills, one per data source used for the answer, each with a coloured dot and the source's name. The category is the kind of data source, not a colour: the frontend maps each category to a fixed dot colour, so sources of the same kind share a colour and an unknown or empty category shows a neutral dot. The pills are for information only and cannot be clicked.",
    sources: [
      { id: 'String | null', label: 'String | null', description: 'String | null', category: 'String | null' },
    ],
  },
  {
    id: 'suggested_questions',
    variant: 'String | null',
    title: 'String | null',
    description: 'A row of clickable question pills the user can ask next, one per suggested question, most important first. The first question is shown highlighted with an arrow. Each pill shows its label; clicking it sends its chipText to the assistant as the next question, or the label when chipText is empty.',
    questions: [
      { id: 'String | null', label: 'String | null', chipText: 'String | null' },
    ],
  },
]

export function briefingRequest(): HalvoraAskRequest {
  return {
    query: BRIEFING_QUERY,
    conversation_history: [],
    // a fresh copy each time, so nothing can change the template
    genui_component: structuredClone(BRIEFING_GENUI_COMPONENTS),
  }
}

/** A typed question: no components, so insights-api sends its static defaults. */
export function questionRequest(query: string, conversationHistory: unknown[] = []): HalvoraAskRequest {
  return { query, conversation_history: conversationHistory, genui_component: [] }
}

// ── Response (filled components) ─────────────────────────────────────────────

export interface AiSummarySection {
  id: string
  heading: string | null
  text: string | null
  /** Numbered points: a bold label and a lighter detail after it. */
  items: { id?: string | null; label?: string | null; detail?: string | null }[] | null
}

export interface AiSummaryCapability {
  id: string
  label: string | null
  description: string | null
  icon: string | null
}

export interface AiSummaryComponent {
  id: 'ai_summary'
  variant: string | null
  title: string | null
  sections: AiSummarySection[] | null
  feedbackEnabled: boolean | null
  capabilities: AiSummaryCapability[] | null
}

export interface SiteSituationMapComponent {
  id: 'site_situation_map'
  variant: string | null
  title: string | null
  heading: string | null
  summary: string | null
  site: { id: string | null; label: string | null; width: number | null; height: number | null; unit: string | null } | null
  zones: { id: string; label: string | null; positionX: number | null; positionY: number | null; width: number | null; height: number | null }[] | null
  issues: { id: string; label: string | null; severity: string | null; chipText: string | null; serialNumber: string | number | null; zoneId: string | null }[] | null
  shapes: { id: string; issueId: string | null; shape: string | null; positionX: number | null; positionY: number | null; width: number | null; height: number | null; radius: number | null; vertices?: { positionX: number | null; positionY: number | null }[] | null; category: string | null }[] | null
}

export interface SourceChipsComponent {
  id: 'source_chips'
  variant: string | null
  title: string | null
  sources: { id: string; label: string | null; description: string | null; category: string | null }[] | null
}

export interface SuggestedQuestionsComponent {
  id: 'suggested_questions'
  variant: string | null
  title: string | null
  questions: { id: string; label: string | null; chipText: string | null }[] | null
}

export interface HalvoraAskResponse {
  ai_summary?: AiSummaryComponent
  site_situation_map?: SiteSituationMapComponent
  source_chips?: SourceChipsComponent
  suggested_questions?: SuggestedQuestionsComponent
  /** Any other component the server fills (e.g. the static defaults data_table, stat_tiles). */
  [componentId: string]: unknown
}

// ── Mapping onto the ApiResponse ChatInterface reads ───────────────────────────

/**
 * A value the server left unfilled still holds the request's type text ("String | null",
 * "critical | warning | info | null"…). Those are placeholders, not content: never show them.
 */
const PLACEHOLDER = /^\s*[\w-]+(\s*\|\s*[\w-]+)*\s*\|\s*null\s*$/i
export const isPlaceholder = (s: unknown): boolean => typeof s === 'string' && PLACEHOLDER.test(s)

const clean = (s: string | null | undefined) =>
  typeof s === 'string' && !isPlaceholder(s) ? s.trim() : ''

/** The summary as chat text: sections as paragraphs, a heading in bold, items as numbered lines (bold label — detail); unfilled placeholders are dropped. */
export function summaryText(summary: AiSummaryComponent | undefined): string | null {
  const blocks = (summary?.sections ?? []).map(section => {
    const lines: string[] = []
    if (clean(section.heading)) lines.push(`**${clean(section.heading)}**`)
    if (clean(section.text)) lines.push(clean(section.text))
    let n = 0
    for (const item of section.items ?? []) {
      const label = clean(item?.label)
      const detail = clean(item?.detail)
      if (!label && !detail) continue
      n += 1
      lines.push(`${n}. ${label ? `**${label}**` : ''}${label && detail ? ' — ' : ''}${detail}`)
    }
    return lines.join('\n')
  }).filter(Boolean)
  return blocks.length > 0 ? blocks.join('\n\n') : null
}

export function toAskResponse(res: HalvoraAskResponse | null | undefined): ApiResponse {
  const chips = (res?.suggested_questions?.questions ?? [])
    .map(q => clean(q.chipText) || clean(q.label))
    .filter(Boolean)
  const sources = (res?.source_chips?.sources ?? [])
    .map(s => clean(s.label))
    .filter(Boolean)
  return {
    meta: { as_of: '', freshness: 'live', persona_id: '', client_id: 'halvora_energy' },
    ai_message: summaryText(res?.ai_summary),
    suggested_chips: chips,
    confidence: null,
    data_sources_used: sources,
    visualization: null,
    // every filled component as it came (site map, capabilities…), for components that render them
    data: res ?? null,
    report: null,
  }
}
