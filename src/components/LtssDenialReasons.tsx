import { motion } from 'framer-motion'
import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface DenialReason {
  label: string
  pct: number
  count?: number
}

export interface LtssDenialReasonsData {
  reasons: DenialReason[]
  heading?: string
  subtitle?: string
}

export default function LtssDenialReasons({ data }: { data: LtssDenialReasonsData }) {
  const sorted = [...data.reasons].sort((a, b) => b.pct - a.pct)

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'Denial Reasons'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-5">{data.subtitle}</p>}

      <div className="space-y-3.5">
        {sorted.map((reason, i) => (
          <div key={reason.label}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] font-medium text-text">{reason.label}</span>
              <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                {reason.count != null && (
                  <span className="text-[11px] text-text-muted tabular-nums">{reason.count.toLocaleString()} cases</span>
                )}
                <span className="text-[13px] font-bold text-text tabular-nums w-9 text-right">{reason.pct}%</span>
              </div>
            </div>
            <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${reason.pct}%` }}
                transition={{ duration: 0.65, delay: i * 0.08, ease: 'easeOut' }}
                className="h-full rounded-full bg-critical-500"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
