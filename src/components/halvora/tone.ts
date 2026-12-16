/** Tones shared by the Halvora answer components: a strong colour for text and a soft fill. */
export type Tone = 'critical' | 'warning' | 'success' | 'info' | 'lavender' | 'slate' | 'neutral'

export const TONES: Record<Tone, { fg: string; bg: string; border: string }> = {
  critical: { fg: '#a8325a', bg: '#fbe8ee', border: '#e7a9bd' },
  warning:  { fg: '#9a6a0c', bg: '#fcf1dc', border: '#ecd29c' },
  success:  { fg: '#2f7a54', bg: '#e8f4ed', border: '#b5dcc6' },
  info:     { fg: '#3a6db3', bg: '#e7effa', border: '#b7cdee' },
  lavender: { fg: '#6d5bcf', bg: '#efebfd', border: '#cfc6f5' },
  slate:    { fg: '#2f4b5f', bg: '#e9eff4', border: '#c5d3de' },
  neutral:  { fg: 'var(--color-text-muted)', bg: 'var(--color-surface-2)', border: 'var(--color-border)' },
}

export const CARD_CLASS = 'rounded-2xl border border-border/70 bg-surface p-4 sm:p-5'
export const CARD_STYLE = { boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }
