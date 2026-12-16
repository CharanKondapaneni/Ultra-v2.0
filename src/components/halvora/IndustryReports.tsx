import { useState } from 'react'
import { ChevronDown, Sparkles } from 'lucide-react'
import { TONES } from './tone'

export interface IndustryReportsProps {
  tag: string
  points: string[]
}

/** A folded panel with what the wider industry reports on the same kind of event. */
export default function IndustryReports({ tag, points }: IndustryReportsProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-2xl border" style={{ borderColor: TONES.info.border, background: `color-mix(in srgb, ${TONES.info.bg} 55%, white)` }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-2 px-4 py-2.5 cursor-pointer"
      >
        <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted">What the industry reports</span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold" style={{ background: TONES.success.bg, color: TONES.success.fg }}>
          <Sparkles className="w-3 h-3" /> {tag}
        </span>
        <ChevronDown className={`w-4 h-4 ml-auto text-text-subtle transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="px-4 pb-3 space-y-1.5 list-disc pl-8 text-[11.5px] text-text-muted leading-relaxed">
          {points.map(p => <li key={p}>{p}</li>)}
        </ul>
      )}
    </div>
  )
}
