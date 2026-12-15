/**
 * Halvora Energy (TrackLynk AI, oil and gas) API calls.
 * Persona context is read exclusively from the JWT — never sent in headers or body.
 * All endpoints require a Bearer token from POST /api/auth/login.
 */

import type { ApiResponse } from './types'
import type { HalvoraKpisResponse } from './halvoraKpis'
import type { HalvoraSignalsResponse } from './halvoraSignals'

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

const post = <T>(path: string, body: Record<string, unknown>) =>
  postJson<ApiResponse<T>>(path, body)

// Persona param is kept for API compatibility with ChatInterface and callers — not sent to the server.
// Halvora signals come from the Insights Server as { priority_signals: { cards: [...] } }, not the
// ApiResponse envelope — see halvoraSignals.ts for the shape and the mapping onto the shared card.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchSignals = (_persona?: HalvoraPersona) =>
  postJson<HalvoraSignalsResponse>('/api/signals', { category: [{ component: 'SignalCard' }] })

// Halvora KPIs come from the Insights Server as { kpis: { cards: [...] } }, not the ApiResponse
// envelope — see halvoraKpis.ts for the shape and the mapping onto the shared KPI tile.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchKpis = (_persona?: HalvoraPersona) =>
  postJson<HalvoraKpisResponse>('/api/kpis', { category: [{ component: 'KpiCarousel' }] })

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchAsk = (_persona: HalvoraPersona | string, query: string, conversationHistory: unknown[] = [], sessionId?: string) =>
  post('/api/ask', { query, conversation_history: conversationHistory, genui_component_ids: [], session_id: sessionId })
