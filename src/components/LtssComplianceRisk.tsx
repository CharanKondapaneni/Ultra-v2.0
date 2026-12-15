import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface ComplianceRiskSegment {
  label: string
  count: number
  color: 'clean' | 'warning' | 'critical' | 'overdue'
}

export interface LtssComplianceRiskData {
  segments: ComplianceRiskSegment[]
  total: number
  heading?: string
  subtitle?: string
}

const COLOR: Record<string, { bar: string; dot: string; badge: string; value: string }> = {
  clean:    { bar: 'bg-success-500',  dot: 'bg-success-500',  badge: 'bg-success-50 text-success-800 border-success-200',   value: 'text-success-700'  },
  warning:  { bar: 'bg-warning-400',  dot: 'bg-warning-400',  badge: 'bg-warning-50 text-warning-800 border-warning-200',   value: 'text-warning-700'  },
  critical: { bar: 'bg-critical-500', dot: 'bg-critical-500', badge: 'bg-critical-50 text-critical-800 border-critical-200', value: 'text-critical-700' },
  overdue:  { bar: 'bg-critical-800', dot: 'bg-critical-800', badge: 'bg-critical-100 text-critical-900 border-critical-300', value: 'text-critical-900' },
}

export default function LtssComplianceRisk({ data }: { data: LtssComplianceRiskData }) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'Compliance Risk — Active Pipeline'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-5">{data.subtitle}</p>}

      {/* Legend grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {data.segments.map((seg) => {
          const c = COLOR[seg.color] ?? COLOR.clean
          const pct = Math.round((seg.count / data.total) * 100)
          return (
            <div key={seg.label} className={`rounded-xl border px-3 py-2.5 ${c.badge}`}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${c.dot}`} />
                <span className="text-[10.5px] font-medium leading-tight">{seg.label}</span>
              </div>
              <p className={`text-[20px] font-bold leading-none tabular-nums ${c.value}`}>
                {seg.count.toLocaleString()}
              </p>
              <p className="text-[10px] mt-0.5 opacity-70">{pct}% of pipeline</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
