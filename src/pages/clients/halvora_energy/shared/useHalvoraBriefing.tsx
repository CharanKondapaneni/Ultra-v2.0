import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Message } from '@/components/chat/ChatMessage'
import SiteSituationMap from '@/components/SiteSituationMap'
import { fetchBriefing } from '@/api/halvoraApi'
import { summaryText, isPlaceholder, type HalvoraAskResponse } from '@/api/halvoraAsk'
import { staticBriefing, QUESTION_ROUTES } from '@/api/halvoraBriefing'
import { halvoraPreparedAnswer } from './preparedAnswers'

/** Window event a page dispatches (detail: the question) to ask it in the Halvora chat. */
export const HALVORA_ASK_EVENT = 'halvora:ask'
const askInChat = (q: string) => window.dispatchEvent(new CustomEvent(HALVORA_ASK_EVENT, { detail: q }))

const NO_CHIPS: string[] = []
const text = (s: string | null | undefined) => (typeof s === 'string' && !isPlaceholder(s) ? s.trim() : '')

/** The live answer counts only when the server actually wrote a summary. */
const hasSummary = (res: HalvoraAskResponse | null | undefined) => !!summaryText(res?.ai_summary)
/** The site map counts only when it has at least one real issue. */
const hasMap = (res: HalvoraAskResponse | null | undefined) =>
  (res?.site_situation_map?.issues ?? []).some(i => text(i.label))

/**
 * The opening briefing for a Halvora Ask page: asks the Insights Server for it, and falls back to
 * the static briefing (greeting with the signed-in person's name) when the answer is empty or fails.
 * Returns the props ChatInterface takes for a page-built greeting.
 */
export function useHalvoraBriefing(name: string) {
  const navigate = useNavigate()
  // undefined: still loading; null: nothing usable came back
  const [live, setLive] = useState<HalvoraAskResponse | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    fetchBriefing()
      .then(res => { if (!cancelled) setLive(hasSummary(res) ? res : null) })
      .catch(() => { if (!cancelled) setLive(null) })
    return () => { cancelled = true }
  }, [])

  const briefing = useMemo(() => {
    if (live === undefined) return null
    const fallback = staticBriefing(name)
    const res = live ?? fallback
    // A live summary without a usable map still gets the static picture
    const map = hasMap(res) ? res.site_situation_map! : fallback.site_situation_map!

    const sources = (res.source_chips?.sources ?? []).filter(s => text(s.label))
    const capability = (res.ai_summary?.capabilities ?? []).find(c => text(c.label))
    const message: Message = {
      id: 'halvora-briefing',
      role: 'assistant',
      text: summaryText(res.ai_summary) ?? '',
      sources: sources.map(s => text(s.label)),
      sourceCategories: Object.fromEntries(sources.map(s => [text(s.label), text(s.category)])),
      capability: capability ? { label: text(capability.label), description: text(capability.description) || null } : undefined,
    }
    const chips = (res.suggested_questions?.questions ?? [])
      .map(q => text(q.chipText) || text(q.label))
      .filter(Boolean)
    return { message, map, chips }
  }, [live, name])

  const inline: ReactNode[] = briefing ? [<SiteSituationMap key="site-map" data={briefing.map} onAsk={askInChat} />] : []

  /** A suggested question opens its page when it has one; otherwise ChatInterface asks it. */
  const onChipClick = (chip: string) => {
    const path = QUESTION_ROUTES[chip]
    if (!path) return false
    navigate(path)
    return true
  }

  return {
    greetingMessage: briefing?.message ?? null,
    greetingInline: inline,
    greetingChips: briefing?.chips ?? NO_CHIPS,
    highlightFirstChip: true,
    onChipClick,
    askEvent: HALVORA_ASK_EVENT,
    preparedAnswer: halvoraPreparedAnswer,
  }
}
