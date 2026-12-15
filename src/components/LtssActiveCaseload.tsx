import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface CaseloadStatus {
  label: string
  count: number
  description?: string
  variant: 'neutral' | 'critical' | 'warning' | 'success'
}

export interface LtssActiveCaseloadData {
  statuses: CaseloadStatus[]
  total?: number
  heading?: string
  subtitle?: string
}

const VARIANT_STYLES: Record<string, { card: string; count: string; dot: string; bar: string }> = {
  neutral:  { card: 'bg-surface-2 border-border-subtle',                    count: 'text-text',         dot: 'bg-text-muted',      bar: 'bg-text-muted/40'    },
  critical: { card: 'bg-critical-50 border-critical-200',                   count: 'text-critical-700', dot: 'bg-critical-500',    bar: 'bg-critical-400'     },
  warning:  { card: 'bg-warning-50 border-warning-200',                     count: 'text-warning-700',  dot: 'bg-warning-400',     bar: 'bg-warning-400'      },
  success:  { card: 'bg-success-50 border-success-200',                     count: 'text-success-700',  dot: 'bg-success-500',     bar: 'bg-success-400'      },
}

export default function LtssActiveCaseload({ data }: { data: LtssActiveCaseloadData }) {
  const total = data.total ?? data.statuses.reduce((s, st) => s + st.count, 0)
  const max = Math.max(...data.statuses.map(s => s.count), 1)

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'Active Caseload by Status'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-4">{data.subtitle}</p>}

      <p className="text-[11px] text-text-muted mb-4">
        <span className="text-[22px] font-bold text-text tabular-nums leading-none mr-1">{total.toLocaleString()}</span>
        active cases total
      </p>

      <div className="space-y-2.5">
        {data.statuses.map((status) => {
          const s = VARIANT_STYLES[status.variant] ?? VARIANT_STYLES.neutral
          const pct = Math.round((status.count / total) * 100)
          const barPct = (status.count / max) * 100

          return (
            <div key={status.label} className={`rounded-xl border px-3.5 py-3 ${s.card}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-text leading-tight">{status.label}</p>
                    {status.description && (
                      <p className="text-[10.5px] text-text-muted leading-tight mt-0.5">{status.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-baseline gap-1.5 flex-shrink-0 ml-3">
                  <span className={`text-[22px] font-bold tabular-nums leading-none ${s.count}`}>{status.count}</span>
                  <span className="text-[10px] text-text-muted">{pct}%</span>
                </div>
              </div>
              <div className="h-1.5 rounded-full bg-black/8 overflow-hidden">
                <div
                  className={`h-full rounded-full ${s.bar} transition-all duration-700`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
