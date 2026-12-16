/**
 * Halvora Energy (TrackLynk AI, oil and gas) API calls.
 * Persona context is read exclusively from the JWT — never sent in headers or body.
 * All endpoints require a Bearer token from POST /api/auth/login.
 */

import type { ApiResponse } from './types'
import type { HalvoraKpisResponse } from './halvoraKpis'
import type { HalvoraSignalsResponse } from './halvoraSignals'
import { GREETING_QUERY, briefingRequest, questionRequest, toAskResponse, type HalvoraAskResponse } from './halvoraAsk'

const BASE = import.meta.env.VITE_ULTRA_API_BASE?.replace(/\/$/, '') ?? 'http://127.0.0.1:8001'

export type HalvoraPersona = 'cust_oilgas' | 'exec_oilgas'

function authHeader(): Record<string, string> {
  const token = localStorage.getItem('ultra_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function postJson<R>(path: string, body: Record<string, unknown>): Promise<R> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader(),
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`POST ${path} → ${res.status}`)
  return res.json() as Promise<R>
}

// Persona param is kept for API compatibility with ChatInterface and callers — not sent to the server.
// Halvora signals come from the Insights Server as { priority_signals: { cards: [...] } }, not the
// ApiResponse envelope — see halvoraSignals.ts for the shape and the mapping onto the shared card.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchSignals = (_persona?: HalvoraPersona) =>
  postJson<HalvoraSignalsResponse>('/api/signals', { category: [{ component: 'priority_signals' }] })

// Halvora KPIs come from the Insights Server as { kpis: { cards: [...] } }, not the ApiResponse
// envelope — see halvoraKpis.ts for the shape and the mapping onto the shared KPI tile.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchKpis = (_persona?: HalvoraPersona) =>
  postJson<HalvoraKpisResponse>('/api/kpis', { category: [{ component: 'kpis' }] })

// Halvora Ask body: { query, conversation_history, genui_component }. The answer is the Insights
// Server's filled components, not the ApiResponse envelope — see halvoraAsk.ts.
// The page's opening 'greeting' call is sent as the morning briefing, asking the server to fill
// ai_summary, site_situation_map, source_chips and suggested_questions.
// sessionId is not part of the Halvora Ask body.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchAsk = async (_persona: HalvoraPersona | string, query: string, conversationHistory: unknown[] = [], _sessionId?: string): Promise<ApiResponse> => {
  const body = query === GREETING_QUERY
    ? briefingRequest()
    : questionRequest(query, conversationHistory)
  const res = await postJson<HalvoraAskResponse>('/api/ask', { ...body })
  return toAskResponse(res)
}

// The opening briefing as the Insights Server filled it (ai_summary, site_situation_map,
// source_chips, suggested_questions). Callers fall back to the static briefing when it is empty.
export const fetchBriefing = () =>
  postJson<HalvoraAskResponse>('/api/ask', { ...briefingRequest() })
