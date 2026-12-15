import { FileEdit, Send, CheckCircle2 } from 'lucide-react'
import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface LtssNoticeQueueData {
  drafts: number
  sent: number
  responded: number
  heading?: string
  subtitle?: string
}

const STAGES = [
  {
    key: 'drafts' as const,
    icon: FileEdit,
    label: 'Drafts awaiting your review',
    sublabel: 'Cases stalled until you send',
    urgent: true,
    card: 'bg-critical-50 border-critical-200',
    icon_: 'text-critical-500',
    count_: 'text-critical-700',
    bar: 'bg-critical-400',
  },
  {
    key: 'sent' as const,
    icon: Send,
    label: 'Sent — waiting on applicant',
    sublabel: 'Ball is in their court',
    urgent: false,
    card: 'bg-warning-50 border-warning-200',
    icon_: 'text-warning-500',
    count_: 'text-warning-700',
    bar: 'bg-warning-400',
  },
  {
    key: 'responded' as const,
    icon: CheckCircle2,
    label: 'Applicant responded',
    sublabel: 'Ready for you to re-check',
    urgent: false,
    card: 'bg-success-50 border-success-200',
    icon_: 'text-success-600',
    count_: 'text-success-700',
    bar: 'bg-success-400',
  },
]

export default function LtssNoticeQueue({ data }: { data: LtssNoticeQueueData }) {
  const counts = { drafts: data.drafts, sent: data.sent, responded: data.responded }
  const total = data.drafts + data.sent + data.responded
  const max = Math.max(...Object.values(counts), 1)

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'My Notice Queue'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-4">{data.subtitle}</p>}

      <p className="text-[11px] text-text-muted mb-4">
        <span className="text-[22px] font-bold text-text tabular-nums leading-none mr-1">{total}</span>
        notices in flight
      </p>

      <div className="space-y-2.5">
        {STAGES.map(({ key, icon: Icon, label, sublabel, urgent, card, icon_, count_, bar }) => {
          const n = counts[key]
          const barPct = (n / max) * 100

          return (
            <div key={key} className={`rounded-xl border px-3.5 py-3 ${card}`}>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Icon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${icon_}`} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-text leading-tight">
                      {label}
                      {urgent && n > 0 && (
                        <span className="ml-1.5 text-[9px] font-bold uppercase tracking-wide bg-critical-500 text-white rounded-full px-1.5 py-0.5 align-middle">
                          Action needed
                        </span>
                      )}
                    </p>
                    <p className="text-[10.5px] text-text-muted mt-0.5">{sublabel}</p>
                  </div>
                </div>
                <span className={`text-[26px] font-bold tabular-nums leading-none flex-shrink-0 ${count_}`}>{n}</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/8 overflow-hidden">
                <div
                  className={`h-full rounded-full ${bar} transition-all duration-700`}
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
