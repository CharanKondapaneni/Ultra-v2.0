import { useState } from 'react'
import { AlertTriangle, Check, ChevronDown, Clock, Gavel, Pencil, Send, ShieldCheck, TrendingUp, UserCheck } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'

export interface ActionStep {
  id: string
  /** The system the step is sent to, and what kind of request it is. */
  system: string
  kind: string
  /** The machine the record comes from, when there is one. */
  machine?: string
  title: string
  change: string
  detail: string
  approver: string
  when: string
  verify: string
}

export interface ActionPlanProps {
  title: string
  decision: string
  ifNothing: string
  whyTrust: string
  steps: ActionStep[]
  footer: string
}

/**
 * The decision, what happens if nobody acts, and the steps ready to send. Nothing is sent by itself:
 * each step can be edited, then sent for approval to the person it names.
 */
export default function ActionPlan({ title, decision, ifNothing, whyTrust, steps, footer }: ActionPlanProps) {
  const [showWhy, setShowWhy] = useState(false)
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<string | null>(null)
  const [edits, setEdits] = useState<Record<string, { title: string; detail: string }>>({})

  const lav = TONES.lavender
  const crit = TONES.critical

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-2.5">{title}</h3>

      <div className="rounded-xl border px-3.5 py-3 mb-4" style={{ background: lav.bg, borderColor: lav.border }}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider" style={{ color: lav.fg }}>
            <Gavel className="w-3 h-3" /> What we decided
          </span>
          <span className="text-[12.5px] font-semibold text-text">{decision}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10.5px] bg-surface" style={{ borderColor: crit.border, color: crit.fg }}>
            <AlertTriangle className="w-3 h-3" />
            <span><span className="font-semibold">If we do nothing:</span> {ifNothing}</span>
          </span>
          <button
            type="button"
            onClick={() => setShowWhy(v => !v)}
            aria-expanded={showWhy}
            className="inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer hover:underline"
            style={{ color: lav.fg }}
          >
            <ShieldCheck className="w-3 h-3" />
            Why we can stand behind it
            <ChevronDown className={`w-3 h-3 transition-transform ${showWhy ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {showWhy && <p className="text-[11px] text-text-muted leading-relaxed mt-2">{whyTrust}</p>}
      </div>

      <div className="flex items-center justify-between mb-2">
        <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-subtle">What happens next: send it from here</span>
        <span className="text-[10px] text-text-subtle">{sent.size} of {steps.length} sent for approval</span>
      </div>

      <div className="space-y-2.5">
        {steps.map((step, i) => {
          const isSent = sent.has(step.id)
          const isEditing = editing === step.id
          const current = edits[step.id] ?? { title: step.title, detail: step.detail }
          return (
            <div key={step.id} className="rounded-xl border border-border-subtle px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <span className="w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center" style={{ background: lav.bg, color: lav.fg }}>{i + 1}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold" style={{ background: lav.bg, color: lav.fg }}>{step.system}</span>
                    <span className="text-[10px] text-text-subtle">{step.kind}</span>
                    {step.machine && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold" style={{ background: TONES.warning.bg, color: TONES.warning.fg }}>
                        A machine: {step.machine}
                      </span>
                    )}
                  </div>
                  {isEditing ? (
                    <div className="space-y-1.5">
                      <input
                        value={current.title}
                        onChange={e => setEdits(p => ({ ...p, [step.id]: { ...current, title: e.target.value } }))}
                        className="w-full rounded-md border border-border px-2 py-1 text-[12.5px] font-semibold text-text bg-surface"
                        aria-label="Step title"
                      />
                      <textarea
                        value={current.detail}
                        onChange={e => setEdits(p => ({ ...p, [step.id]: { ...current, detail: e.target.value } }))}
                        rows={2}
                        className="w-full rounded-md border border-border px-2 py-1 text-[11px] text-text-muted bg-surface"
                        aria-label="Step detail"
                      />
                    </div>
                  ) : (
                    <div className="text-[12.5px] font-semibold text-text">{current.title}</div>
                  )}
                  <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold" style={{ background: TONES.success.bg, color: TONES.success.fg }}>
                    <TrendingUp className="w-3 h-3" /> What it changes: {step.change}
                  </span>
                  {!isEditing && <p className="text-[11px] text-text-muted mt-1.5">{current.detail}</p>}
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-[9.5px] text-text-subtle">
                    <span className="inline-flex items-center gap-1"><UserCheck className="w-3 h-3" /> Who approves: {step.approver}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {step.when}</span>
                  </div>
                  <div className="inline-flex items-center gap-1 mt-0.5 text-[9.5px] text-text-subtle">
                    <ShieldCheck className="w-3 h-3" /> How we know it worked: {step.verify}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {!isSent && (
                    <button
                      type="button"
                      onClick={() => setEditing(isEditing ? null : step.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-border text-[10.5px] font-medium text-text hover:border-brand/40 cursor-pointer"
                    >
                      {isEditing ? <Check className="w-3 h-3" /> : <Pencil className="w-3 h-3" />}
                      {isEditing ? 'Done' : 'Edit'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isSent}
                    onClick={() => { setEditing(null); setSent(p => new Set(p).add(step.id)) }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10.5px] font-semibold transition-colors ${
                      isSent ? 'cursor-default' : 'text-white cursor-pointer hover:opacity-90'
                    }`}
                    style={isSent ? { background: TONES.success.bg, color: TONES.success.fg } : { background: '#1f4f5c' }}
                  >
                    {isSent ? <Check className="w-3 h-3" /> : <Send className="w-3 h-3" />}
                    {isSent ? 'Sent for approval' : 'Send for approval'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <p className="text-[12px] text-text-muted mt-3">{footer}</p>
    </div>
  )
}
