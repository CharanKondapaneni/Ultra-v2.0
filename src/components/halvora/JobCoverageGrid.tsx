import { Box } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'

export interface JobCoverageGridProps {
  title: string
  total: number
  /** The jobs without the signal, numbered in order; they are drawn first in the grid. */
  flagged: string[]
  caption: string
  footnote?: string
}

/** One box per live job; the flagged ones are highlighted and numbered, with their names beside. */
export default function JobCoverageGrid({ title, total, flagged, caption, footnote }: JobCoverageGridProps) {
  const t = TONES.critical
  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-3">{title}</h3>
      <div className="rounded-xl border border-border-subtle p-4">
        <div className="text-3xl font-bold leading-none" style={{ color: t.fg }}>
          {flagged.length} of {total}
        </div>
        <div className="text-[11px] text-text-muted mt-1 mb-3">{caption}</div>
        <div className="flex flex-wrap gap-6 items-start">
          <div className="grid grid-cols-10 gap-1.5">
            {Array.from({ length: total }, (_, i) => {
              const isFlagged = i < flagged.length
              return (
                <span
                  key={i}
                  className="relative w-6 h-6 rounded-full flex items-center justify-center border"
                  style={isFlagged
                    ? { background: t.bg, borderColor: t.fg, color: t.fg }
                    : { background: 'var(--color-surface-2)', borderColor: 'var(--color-border)', color: 'var(--color-text-subtle)' }}
                  title={isFlagged ? flagged[i] : 'Has the fast safety signal'}
                >
                  <Box className="w-3.5 h-3.5" />
                  {isFlagged && (
                    <span
                      className="absolute -top-1 -right-1 w-3 h-3 rounded-full text-[7px] font-bold text-white flex items-center justify-center"
                      style={{ background: t.fg }}
                    >
                      {i + 1}
                    </span>
                  )}
                </span>
              )
            })}
          </div>
          <ol className="space-y-1.5">
            {flagged.map((job, i) => (
              <li key={job} className="flex items-center gap-1.5 text-[11.5px] text-text">
                <span className="w-3.5 h-3.5 rounded-full text-[8px] font-bold text-white flex items-center justify-center" style={{ background: t.fg }}>
                  {i + 1}
                </span>
                {job}
              </li>
            ))}
          </ol>
        </div>
      </div>
      {footnote && <p className="text-[11.5px] text-text-muted mt-3">{footnote}</p>}
    </div>
  )
}
