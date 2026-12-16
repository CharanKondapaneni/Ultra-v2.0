import { ArrowRight, TrendingDown } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'

export interface BeforeAfterCardProps {
  title: string
  beforeLabel: string
  before: string
  afterLabel: string
  after: string
  /** The gain, shown as a green tag under the before value. */
  gain?: string
  footnote?: string
}

/** A value before and after a change, side by side, with the gain. */
export default function BeforeAfterCard({ title, beforeLabel, before, afterLabel, after, gain, footnote }: BeforeAfterCardProps) {
  const ok = TONES.success
  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-3">{title}</h3>
      <div className="rounded-xl border border-border-subtle px-4 py-3 grid grid-cols-[1fr_auto_1fr] items-start gap-4">
        <div>
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-text-subtle">{beforeLabel}</div>
          <div className="text-3xl font-bold leading-tight text-text-muted">{before}</div>
          {gain && (
            <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-md border text-[10.5px] font-semibold" style={{ background: ok.bg, color: ok.fg, borderColor: ok.border }}>
              <TrendingDown className="w-3 h-3" /> {gain}
            </span>
          )}
        </div>
        <ArrowRight className="w-4 h-4 text-text-subtle mt-6" />
        <div>
          <div className="text-[9.5px] font-bold uppercase tracking-wider" style={{ color: ok.fg }}>{afterLabel}</div>
          <div className="text-3xl font-bold leading-tight" style={{ color: ok.fg }}>{after}</div>
        </div>
      </div>
      {footnote && <p className="text-[11.5px] text-text-muted mt-3">{footnote}</p>}
    </div>
  )
}
