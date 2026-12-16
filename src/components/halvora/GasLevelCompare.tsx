import { ArrowRight, TrendingDown } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'

export interface GasLevelCompareProps {
  title: string
  /** The worst reading, against the safe limit. */
  reading: number
  readingLabel: string
  limit: number
  /** Before and after a fix. */
  beforeLabel: string
  afterLabel: string
  after: number
  footnote?: string
}

/** A reading on a bar against its safe limit, beside the same reading before and after the fix. */
export default function GasLevelCompare({ title, reading, readingLabel, limit, beforeLabel, afterLabel, after, footnote }: GasLevelCompareProps) {
  const crit = TONES.critical
  const ok = TONES.success
  const max = Math.max(reading, limit) * 1.15
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`
  const times = limit > 0 ? Math.round(reading / limit) : 0
  const afterSafe = after <= limit

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-3">{title}</h3>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
        <div className="rounded-xl border border-border-subtle px-4 py-3">
          <div className="text-3xl font-bold leading-none" style={{ color: reading > limit ? crit.fg : ok.fg }}>{reading}</div>
          <div className="text-[11px] text-text-muted mt-1">{readingLabel}</div>

          <div className="relative mt-7 mb-6">
            {reading > limit && (
              <div
                className="absolute -top-5 text-[10px] font-semibold text-right"
                style={{ left: pct(limit), width: `calc(${pct(reading)} - ${pct(limit)})`, color: crit.fg }}
              >
                {times} times the safe limit
              </div>
            )}
            <div className="h-3 rounded-full bg-surface-2 border border-border-subtle relative overflow-visible">
              <div className="absolute inset-y-0 left-0 rounded-full border" style={{ width: pct(reading), background: crit.bg, borderColor: crit.fg }} />
              {reading > limit && (
                <div
                  className="absolute -top-1.5 -bottom-1.5 border-t border-r border-dashed"
                  style={{ left: pct(limit), width: `calc(${pct(reading)} - ${pct(limit)})`, borderColor: crit.fg }}
                />
              )}
              <div className="absolute -top-1.5 -bottom-1.5 w-0.5 bg-text" style={{ left: pct(limit) }} />
            </div>
            <div className="absolute top-5 text-[10px] font-semibold text-text -translate-x-1/2" style={{ left: pct(limit) }}>
              Safe limit {limit}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle px-4 py-3 flex items-start gap-4">
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-text-subtle">{beforeLabel}</div>
            <div className="text-3xl font-bold leading-tight text-text-muted">{reading}</div>
            {afterSafe && (
              <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-md border text-[10.5px] font-semibold" style={{ background: ok.bg, color: ok.fg, borderColor: ok.border }}>
                <TrendingDown className="w-3 h-3" /> Under the safe limit
              </span>
            )}
          </div>
          <ArrowRight className="w-4 h-4 text-text-subtle mt-6 flex-shrink-0" />
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-wider" style={{ color: afterSafe ? ok.fg : crit.fg }}>{afterLabel}</div>
            <div className="text-3xl font-bold leading-tight" style={{ color: afterSafe ? ok.fg : crit.fg }}>{after}</div>
          </div>
        </div>
      </div>
      {footnote && <p className="text-[11.5px] mt-3" style={{ color: crit.fg }}>{footnote}</p>}
    </div>
  )
}
