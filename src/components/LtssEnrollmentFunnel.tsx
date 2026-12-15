import { motion } from 'framer-motion'
import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface FunnelStage {
  label: string
  count: number
  dropLabel?: string
}

export interface LtssEnrollmentFunnelData {
  stages: FunnelStage[]
  heading?: string
  subtitle?: string
}

const STAGE_COLORS = [
  'bg-brand',
  'bg-brand/85',
  'bg-brand/70',
  'bg-brand/55',
  'bg-success-600',
]

export default function LtssEnrollmentFunnel({ data }: { data: LtssEnrollmentFunnelData }) {
  const max = data.stages[0]?.count ?? 1

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'Application Funnel'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-5">{data.subtitle}</p>}

      <div className="space-y-2.5">
        {data.stages.map((stage, i) => {
          const pct = (stage.count / max) * 100
          const color = STAGE_COLORS[Math.min(i, STAGE_COLORS.length - 1)]
          const isLast = i === data.stages.length - 1
          return (
            <div key={stage.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[12px] font-medium text-text">{stage.label}</span>
                <div className="flex items-center gap-3">
                  {stage.dropLabel && !isLast && (
                    <span className="text-[10.5px] font-semibold text-critical-600 bg-critical-50 border border-critical-200 rounded-full px-2 py-0.5">
                      ↓ {stage.dropLabel}
                    </span>
                  )}
                  <span className="text-[14px] font-bold text-text tabular-nums w-16 text-right">
                    {stage.count.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="h-6 rounded-lg bg-surface-2 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(pct, 6)}%` }}
                  transition={{ duration: 0.7, delay: i * 0.1, ease: 'easeOut' }}
                  className={`h-full rounded-lg flex items-center ${color}`}
                >
                  <span className="pl-2.5 text-[10.5px] font-bold text-white whitespace-nowrap">
                    {Math.round(pct)}%
                  </span>
                </motion.div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
