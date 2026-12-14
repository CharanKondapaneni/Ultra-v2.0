import { useState, useMemo, useEffect, useRef, Fragment } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle, CheckCircle2, Info, Clock, FileText, Send,
  ChevronDown, ChevronUp, Search,
} from 'lucide-react'
import { fetchGeneric, postDecision, postNoticeUpdate, postNoticeSend } from '@/api/mdhApi'

// ─── Types ────────────────────────────────────────────────────────────────────

type Severity    = 'critical' | 'warning' | 'info' | 'clear' | 'overdue'
type AgentKey    = 'completeness' | 'consistency' | 'clock' | 'notice'
type NoticeStatus = 'none' | 'draft' | 'sent'

interface AgentFlag {
  id: string
  severity: Severity
  description: string
  explanation: string
  confidence: number
  evidence: Record<string, string>
}

interface AgentRun {
  key: AgentKey
  label: string
  ranAt: string | null
  durationSec: number
  status: 'ok' | 'flags' | 'failed' | 'pending'
  flags: AgentFlag[]
  noticeStatus?: NoticeStatus
  noticeId?: string
  noticeSentAt?: string
  noticeSentBy?: string
  noticeText?: string
}

interface Case {
  id: string
  applicantName: string
  submittedAt: string
  status: string
  severity?: Severity
  agents: AgentRun[]
}

// ─── Dummy Data ───────────────────────────────────────────────────────────────

const CASES: Case[] = [
  {
    id: 'APP-00042', applicantName: 'Maria Elena Rodriguez',
    submittedAt: '2024-09-21T09:14:00Z', status: 'Under Review',
    agents: [
      {
        key: 'completeness', label: 'Completeness Agent', ranAt: '2024-12-02T14:12:00Z', durationSec: 1.3, status: 'flags',
        flags: [
          {
            id: 'f1', severity: 'critical', confidence: 1.0,
            description: 'Functional assessment is missing from the application package.',
            explanation: 'The functional assessment is a required document completed by a licensed assessor that determines the applicant\'s level of care need. Without it, the state cannot evaluate whether the applicant qualifies for home and community-based services. The applicant must contact Maryland Access Point to schedule an in-home assessment.',
            evidence: { expected_doc_type: 'functional_assessment', found_doc_types: 'application_form, pay_stub' },
          },
          {
            id: 'f2', severity: 'warning', confidence: 0.87,
            description: 'Income verification documents are older than 90 days.',
            explanation: 'MDH policy requires income documentation dated within the past 90 days. The submitted pay stub is dated July 3, 2024, which is 91 days before the submission date. The applicant should provide a more recent pay stub, bank statement, or SSA benefits letter.',
            evidence: { doc_type: 'pay_stub', doc_date: '2024-07-03', days_old: '91', threshold_days: '90' },
          },
        ],
      },
      { key: 'consistency', label: 'Consistency Agent', ranAt: '2024-12-02T14:12:02Z', durationSec: 0.9, status: 'ok', flags: [] },
      {
        key: 'clock', label: 'Clock Agent', ranAt: '2024-12-02T14:12:03Z', durationSec: 0.4, status: 'flags',
        flags: [
          {
            id: 'f3', severity: 'warning', confidence: 1.0,
            description: 'Application is approaching the 90-day decision deadline.',
            explanation: 'Maryland COMAR 10.09.36.08 requires a final eligibility determination within 90 days. This application was submitted September 21, 2024. Without action in the next 18 days, MDH will be out of compliance and subject to a federal reporting obligation.',
            evidence: { submitted_at: '2024-09-21', days_elapsed: '72', deadline_days: '90', days_remaining: '18' },
          },
        ],
      },
      {
        key: 'notice', label: 'Notice Agent', ranAt: '2024-12-02T14:12:04Z', durationSec: 2.1, status: 'flags',
        noticeStatus: 'draft',
        noticeText: `Maryland Department of Health\nOffice of Long-Term Services and Supports\n\nDate: December 2, 2024\n\nRE: Application for LTSS Benefits — APP-00042\nApplicant: Maria Elena Rodriguez\n\nDear Ms. Rodriguez,\n\nYour application is currently incomplete and requires additional documentation before we can proceed.\n\nREQUIRED DOCUMENTS:\n\n1. Functional Assessment (Form DDA-39)\n   Please contact Maryland Access Point at 1-844-627-5465 to schedule an in-home assessment.\n\n2. Updated Income Verification\n   Please submit income documentation dated within the last 90 days (pay stub, bank statement, or SSA letter).\n\nPlease submit within 30 days at mdh.maryland.gov/ltss or mail to MDH LTSS Unit, PO Box 8000, Baltimore, MD 21244.\n\nSincerely,\nJordan Ellis\nCaseworker / Supervisor\nMaryland Department of Health — LTSS Unit`,
        flags: [],
      },
    ],
  },
  {
    id: 'APP-00057', applicantName: 'James Darnell Williams',
    submittedAt: '2024-09-10T11:30:00Z', status: 'Under Review',
    agents: [
      {
        key: 'completeness', label: 'Completeness Agent', ranAt: '2024-12-02T13:50:00Z', durationSec: 1.1, status: 'flags',
        flags: [
          {
            id: 'f4', severity: 'critical', confidence: 0.98,
            description: 'Physician certification of medical necessity is absent.',
            explanation: 'The PACE and Brain Injury Waiver programs require a physician certification confirming the applicant meets clinical criteria for nursing-facility-level care. This form must be completed by a licensed physician who has examined the applicant within the last six months.',
            evidence: { required_form: 'MDH-LTSS-110', found_docs: 'application_form, id_copy', programs_affected: 'PACE, BI Waiver' },
          },
        ],
      },
      {
        key: 'consistency', label: 'Consistency Agent', ranAt: '2024-12-02T13:50:01Z', durationSec: 1.4, status: 'flags',
        flags: [
          {
            id: 'f5', severity: 'warning', confidence: 0.82,
            description: 'Date of birth on application does not match identity document.',
            explanation: 'The application lists March 14, 1951, but the driver\'s license shows March 14, 1950. The applicant should provide a birth certificate or Social Security card as the authoritative source.',
            evidence: { application_dob: '1951-03-14', id_document_dob: '1950-03-14', id_doc_type: 'drivers_license' },
          },
        ],
      },
      {
        key: 'clock', label: 'Clock Agent', ranAt: '2024-12-02T13:50:02Z', durationSec: 0.3, status: 'flags',
        flags: [
          {
            id: 'f6', severity: 'critical', confidence: 1.0,
            description: 'Application is 83 days pending — 7 days to 90-day deadline.',
            explanation: 'Federal Medicaid regulations and Maryland COMAR 10.09.36.08 require a final determination within 90 days. If a determination cannot be made, a good-cause extension must be documented and the applicant notified before the deadline.',
            evidence: { submitted_at: '2024-09-10', days_elapsed: '83', days_remaining: '7', regulatory_citation: 'COMAR 10.09.36.08' },
          },
        ],
      },
      {
        key: 'notice', label: 'Notice Agent', ranAt: '2024-12-02T13:50:03Z', durationSec: 1.8, status: 'flags',
        noticeStatus: 'sent', noticeSentAt: '2024-11-15T10:22:00Z', noticeSentBy: 'Jordan Ellis',
        noticeText: `Maryland Department of Health\nOffice of Long-Term Services and Supports\n\nDate: November 15, 2024\n\nRE: Application for LTSS Benefits — APP-00057\n\nDear Mr. Williams,\n\nYour application requires a physician certification of medical necessity and a corrected date of birth document. Please submit within 30 days.\n\nSincerely,\nJordan Ellis\nCaseworker / Supervisor\nMaryland Department of Health — LTSS Unit`,
        flags: [],
      },
    ],
  },
  {
    id: 'APP-00061', applicantName: 'Dorothy Annette Simmons',
    submittedAt: '2024-10-28T14:05:00Z', status: 'Under Review',
    agents: [
      { key: 'completeness', label: 'Completeness Agent', ranAt: '2024-12-02T09:30:00Z', durationSec: 0.8, status: 'ok', flags: [] },
      { key: 'consistency',  label: 'Consistency Agent',  ranAt: '2024-12-02T09:30:01Z', durationSec: 1.2, status: 'ok', flags: [] },
      { key: 'clock',        label: 'Clock Agent',        ranAt: '2024-12-02T09:30:02Z', durationSec: 0.3, status: 'ok', flags: [] },
      { key: 'notice',       label: 'Notice Agent',       ranAt: '2024-12-02T09:30:03Z', durationSec: 0.6, status: 'ok', noticeStatus: 'none', flags: [] },
    ],
  },
  {
    id: 'APP-00074', applicantName: 'Robert Eugene Patterson',
    submittedAt: '2024-11-18T08:45:00Z', status: 'Under Review',
    agents: [
      {
        key: 'completeness', label: 'Completeness Agent', ranAt: '2024-12-02T11:00:00Z', durationSec: 1.0, status: 'flags',
        flags: [
          {
            id: 'f7', severity: 'info', confidence: 0.71,
            description: 'Release of information consent form is missing a witness signature.',
            explanation: 'The consent form was submitted but the witness signature line is blank. While non-blocking, it may cause delays during third-party record retrieval.',
            evidence: { form: 'MDH-LTSS-ROI', missing_field: 'witness_signature', blocking: 'false' },
          },
        ],
      },
      { key: 'consistency', label: 'Consistency Agent', ranAt: '2024-12-02T11:00:01Z', durationSec: 0.9, status: 'ok', flags: [] },
      { key: 'clock',       label: 'Clock Agent',       ranAt: '2024-12-02T11:00:02Z', durationSec: 0.4, status: 'ok', flags: [] },
      { key: 'notice',      label: 'Notice Agent',      ranAt: '2024-12-02T11:00:03Z', durationSec: 0.5, status: 'ok', noticeStatus: 'none', flags: [] },
    ],
  },
  {
    id: 'APP-00088', applicantName: 'Gloria Jean Washington',
    submittedAt: '2024-10-04T16:20:00Z', status: 'Under Review',
    agents: [
      {
        key: 'completeness', label: 'Completeness Agent', ranAt: '2024-12-02T08:00:00Z', durationSec: 1.5, status: 'flags',
        flags: [
          {
            id: 'f8', severity: 'critical', confidence: 0.95,
            description: 'Level of care evaluation (Form DDA-10A) is missing.',
            explanation: 'Applications for Residential and Transitional Housing programs require a completed DDA-10A evaluation conducted by a DDA evaluator. Without it, program eligibility cannot be established.',
            evidence: { required_form: 'DDA-10A', programs_affected: 'REM, TBI Waiver', evaluator_type: 'DDA licensed evaluator' },
          },
        ],
      },
      {
        key: 'consistency', label: 'Consistency Agent', ranAt: '2024-12-02T08:00:01Z', durationSec: 1.1, status: 'flags',
        flags: [
          {
            id: 'f9', severity: 'warning', confidence: 0.76,
            description: 'Residential address on application differs from utility bill.',
            explanation: 'The application lists 1420 Edmondson Ave, but the utility bill shows 1420 Edmondson Ave Apt 2B. The full unit designation is required for home and community-based service planning.',
            evidence: { application_address: '1420 Edmondson Ave, Baltimore, MD 21223', document_address: '1420 Edmondson Ave Apt 2B, Baltimore, MD 21223' },
          },
        ],
      },
      {
        key: 'clock', label: 'Clock Agent', ranAt: '2024-12-02T08:00:02Z', durationSec: 0.4, status: 'flags',
        flags: [
          {
            id: 'f10', severity: 'critical', confidence: 1.0,
            description: 'Application is 59 days pending — entering elevated monitoring window.',
            explanation: 'Applications between 45–80 days pending must be reviewed weekly under Maryland policy. This should be escalated if the missing level of care evaluation is not received within 7 days.',
            evidence: { submitted_at: '2024-10-04', days_elapsed: '59', threshold_days: '45', policy: 'MDH LTSS Ops Manual §4.3' },
          },
        ],
      },
      {
        key: 'notice', label: 'Notice Agent', ranAt: '2024-12-02T08:00:03Z', durationSec: 2.3, status: 'flags',
        noticeStatus: 'draft',
        noticeText: `Maryland Department of Health\nOffice of Long-Term Services and Supports\n\nDate: December 2, 2024\n\nRE: Application for LTSS Benefits — APP-00088\nApplicant: Gloria Jean Washington\n\nDear Ms. Washington,\n\nYour application is currently incomplete. Please provide:\n\n1. Level of Care Evaluation (Form DDA-10A) — Contact your DDA regional office.\n2. Corrected residential address including full unit designation.\n\nSubmit within 30 days at mdh.maryland.gov/ltss.\n\nSincerely,\nJordan Ellis\nCaseworker / Supervisor\nMaryland Department of Health — LTSS Unit`,
        flags: [],
      },
    ],
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysPending(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
}

function caseSeverity(c: Case, agentsLoaded: boolean): Severity {
  if (!agentsLoaded && c.agents.length === 0) return c.severity ?? 'info'
  const all = c.agents.flatMap(a => a.flags)
  if (all.some(f => f.severity === 'critical')) return 'critical'
  if (all.some(f => f.severity === 'warning'))  return 'warning'
  if (all.some(f => f.severity === 'info'))     return 'info'
  return 'clear'
}

function relativeTime(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

// ─── Design-system severity maps (mirrors DisclosureCalendarPage pattern) ────

const SEV_STYLES = {
  critical: {
    border: 'border-critical-200', bg: 'bg-critical-50', activeBg: 'bg-critical-100',
    icon: AlertTriangle, iconCls: 'text-critical-500',
    chip: 'bg-critical-100 text-critical-800',
    flagCard: 'bg-critical-50 border-critical-200 border-l-critical-500',
    flagText: 'text-critical-700', label: 'Critical',
  },
  warning: {
    border: 'border-warning-200', bg: 'bg-warning-50', activeBg: 'bg-warning-100',
    icon: AlertTriangle, iconCls: 'text-warning-500',
    chip: 'bg-warning-100 text-warning-800',
    flagCard: 'bg-warning-50 border-warning-200 border-l-warning-400',
    flagText: 'text-warning-700', label: 'Warning',
  },
  info: {
    border: 'border-info-200', bg: 'bg-info-50', activeBg: 'bg-info-100',
    icon: Info, iconCls: 'text-info-500',
    chip: 'bg-info-100 text-info-800',
    flagCard: 'bg-info-50 border-info-200 border-l-info-400',
    flagText: 'text-info-700', label: 'Info',
  },
  clear: {
    border: 'border-success-200', bg: 'bg-success-50', activeBg: 'bg-success-100',
    icon: CheckCircle2, iconCls: 'text-success-500',
    chip: 'bg-success-100 text-success-800',
    flagCard: 'bg-success-50 border-success-200 border-l-success-500',
    flagText: 'text-success-700', label: 'Clear',
  },
  overdue: {
    border: 'border-critical-300', bg: 'bg-critical-50', activeBg: 'bg-critical-100',
    icon: AlertTriangle, iconCls: 'text-critical-600',
    chip: 'bg-critical-500 text-white',
    flagCard: 'bg-critical-50 border-critical-300 border-l-critical-600',
    flagText: 'text-critical-800', label: 'Overdue',
  },
}

const AGENT_META: Record<AgentKey, { icon: React.ElementType; label: string }> = {
  completeness: { icon: FileText,     label: 'Completeness Agent' },
  consistency:  { icon: CheckCircle2, label: 'Consistency Agent'  },
  clock:        { icon: Clock,        label: 'Clock Agent'        },
  notice:       { icon: Send,         label: 'Notice Agent'       },
}


// ─── Sub-components ───────────────────────────────────────────────────────────

function DayChip({ days }: { days: number }) {
  if (days >= 90) return <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-critical-500 text-white animate-pulse">OVERDUE</span>
  if (days >= 80) return <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-critical-100 text-critical-800">{days}d</span>
  if (days >= 45) return <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-warning-100 text-warning-800">{days}d</span>
  return <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-success-100 text-success-800">{days}d</span>
}

function AgentStatusLine({ agent }: { agent: AgentRun }) {
  if (agent.key === 'notice') {
    if (agent.noticeStatus === 'sent')  return <span className="text-[11px] text-info-600">Notice sent</span>
    if (agent.noticeStatus === 'draft') return <span className="text-[11px] text-brand font-medium">Draft ready for review</span>
    if (agent.status === 'pending') return <span className="text-[11px] text-text-muted">Not processed yet</span>
    return <span className="text-[11px] text-success-600">No notice needed</span>
  }
  if (agent.status === 'pending') return <span className="text-[11px] text-text-muted">Not processed yet</span>
  if (agent.status === 'failed')  return <span className="text-[11px] text-critical-600">Run failed</span>
  if (!agent.flags.length) return <span className="text-[11px] text-success-600">No flags</span>
  const crit = agent.flags.filter(f => f.severity === 'critical').length
  const warn = agent.flags.filter(f => f.severity === 'warning').length
  if (crit && warn) return <span className="text-[11px] text-text-muted">{agent.flags.length} flags ({crit} critical, {warn} warning)</span>
  if (crit) return <span className="text-[11px] text-critical-600">{crit} critical {crit === 1 ? 'flag' : 'flags'}</span>
  if (warn) return <span className="text-[11px] text-warning-600">{warn} warning {warn === 1 ? 'flag' : 'flags'}</span>
  return <span className="text-[11px] text-text-muted">{agent.flags.length} flags</span>
}

function FlagCard({ flag }: { flag: AgentFlag }) {
  const [open, setOpen] = useState(false)
  const s = SEV_STYLES[flag.severity] ?? SEV_STYLES.info
  const Icon = s.icon
  return (
    <div className={`rounded-xl border border-l-4 ${s.flagCard} p-4 mb-3`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${s.iconCls}`} />
          <span className={`text-[10.5px] font-bold uppercase tracking-wide ${s.flagText}`}>{s.label}</span>
        </div>
        <span className="text-[10.5px] text-text-muted tabular-nums flex-shrink-0">confidence {flag.confidence.toFixed(2)}</span>
      </div>
      <p className="text-sm font-semibold text-text mb-1.5 leading-snug">{flag.description}</p>
      <p className="text-xs text-text-muted leading-relaxed mb-3">{flag.explanation}</p>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-[11px] text-text-muted hover:text-text transition-colors"
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        Evidence
      </button>
      {open && (
        <div className="mt-2 rounded-lg bg-surface-2 border border-border-subtle px-3 py-2.5 space-y-1">
          {Object.entries(flag.evidence).map(([k, v]) => (
            <p key={k} className="text-[11.5px] font-mono">
              <span className="text-text-muted">{k}:</span>{' '}<span className="text-text">{v}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

interface NoticePanelProps {
  agent: AgentRun
  onSendSuccess: (sentAt: string) => void
  actionTaken: string | null
  onAction: (type: 'approve' | 'info' | 'deny') => void
}

function NoticeMarkdown({ text }: { text: string }) {
  const lines = text.split('\n')
  const nodes: React.ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const trimmed = raw.trim()
    if (!trimmed || trimmed === '---') { i++; continue }
    if (/^#{1,3}\s/.test(trimmed)) {
      const content = trimmed.replace(/^#{1,3}\s/, '')
      nodes.push(<p key={i} className="text-xs font-bold text-text mt-3 mb-0.5">{renderInline(content)}</p>)
    } else if (/^\*\*[^*]+\*\*$/.test(trimmed)) {
      nodes.push(<p key={i} className="text-xs font-semibold text-text mt-2">{renderInline(trimmed)}</p>)
    } else if (/^\d+\.\s/.test(trimmed)) {
      const items: React.ReactNode[] = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        const li = lines[i].trim().replace(/^\d+\.\s/, '')
        items.push(<li key={i} className="text-xs text-text-muted leading-relaxed">{renderInline(li)}</li>)
        i++
      }
      nodes.push(<ol key={`ol-${i}`} className="list-decimal list-inside space-y-1 my-1.5">{items}</ol>)
      continue
    } else if (/^-\s/.test(trimmed)) {
      const items: React.ReactNode[] = []
      while (i < lines.length && /^-\s/.test(lines[i].trim())) {
        const li = lines[i].trim().replace(/^-\s/, '')
        items.push(<li key={i} className="text-xs text-text-muted leading-relaxed">{renderInline(li)}</li>)
        i++
      }
      nodes.push(<ul key={`ul-${i}`} className="list-disc list-inside space-y-1 my-1.5">{items}</ul>)
      continue
    } else {
      nodes.push(<p key={i} className="text-xs text-text-muted leading-relaxed">{renderInline(trimmed)}</p>)
    }
    i++
  }
  return <div className="space-y-1">{nodes}</div>
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i} className="font-semibold text-text">{part.slice(2, -2)}</strong>
      : <Fragment key={i}>{part}</Fragment>
  )
}

function NoticePanel({ agent, onSendSuccess, actionTaken, onAction }: NoticePanelProps) {
  const [editing, setEditing]     = useState(false)
  const [text, setText]           = useState(agent.noticeText ?? '')
  const [saving, setSaving]       = useState(false)
  const [sending, setSending]     = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)

  const isSent = agent.noticeStatus === 'sent'
  const isDraft = agent.noticeStatus === 'draft'

  if (!agent.noticeStatus || agent.noticeStatus === 'none') {
    return (
      <div className="rounded-xl border border-success-200 bg-success-50 p-4 flex items-start gap-3">
        <CheckCircle2 className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-success-800">No notice required</p>
          <p className="text-xs text-success-700 mt-0.5">All check agents found no issues. This application is complete and consistent.</p>
        </div>
      </div>
    )
  }

  async function handleSaveEdit() {
    if (!agent.noticeId) { setEditing(false); return }
    setSaving(true)
    setSaveError(null)
    try {
      await postNoticeUpdate(agent.noticeId, text)
      setEditing(false)
    } catch {
      setSaveError('Failed to save — please try again')
    } finally {
      setSaving(false)
    }
  }

  async function handleSend() {
    if (!agent.noticeId) return
    setSending(true)
    setSendError(null)
    try {
      await postNoticeSend(agent.noticeId)
      onSendSuccess(new Date().toISOString())
    } catch {
      setSendError('Failed to send — please try again')
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <p className="text-sm font-semibold text-text">{isSent ? 'Notice Sent' : 'Notice Draft'}</p>
        {isSent && <span className="flex items-center gap-1 text-xs text-success-600"><CheckCircle2 className="w-3.5 h-3.5" /> Sent</span>}
      </div>
      <p className="text-xs text-text-muted mb-3">
        {isSent
          ? <>Sent {fmtDateTime(agent.noticeSentAt ?? new Date().toISOString())} · Applicant response: Awaiting</>
          : agent.ranAt ? <>Generated {fmtDateTime(agent.ranAt)}</> : 'Draft ready for review'
        }
      </p>

      {editing && !isSent
        ? <textarea
            className="w-full text-xs leading-relaxed border border-brand rounded-xl p-4 bg-surface text-text h-56 resize-none outline-none font-sans"
            value={text}
            onChange={e => setText(e.target.value)}
          />
        : <div className="rounded-xl border border-border-subtle bg-surface-2 p-4 max-h-56 overflow-y-auto">
            <NoticeMarkdown text={text} />
          </div>
      }

      {saveError && <p className="text-[11px] text-critical-600 mt-1.5">{saveError}</p>}
      {sendError && <p className="text-[11px] text-critical-600 mt-1.5">{sendError}</p>}

      {!isSent && (
        <div className="flex gap-2 mt-3">
          {editing
            ? <button
                onClick={handleSaveEdit}
                disabled={saving}
                className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-brand text-brand hover:bg-brand/5 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            : <button
                onClick={() => setEditing(true)}
                disabled={!isDraft}
                className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-border-subtle text-text hover:bg-surface-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Edit Notice
              </button>
          }
          {!editing && (
            <button
              onClick={handleSend}
              disabled={!isDraft || sending}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-brand text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {sending ? 'Sending…' : 'Send to Applicant'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

let inflightCaseList: Promise<void> | null = null
const inflightAgentRuns: Record<string, Promise<void>> = {}

export default function CaseworkPage() {
  const [search, setSearch]           = useState('')
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null)
  const [selectedAgentKey, setSelectedAgentKey] = useState<AgentKey | null>(null)
  const [actionTaken, setActionTaken]   = useState<string | null>(null)
  const [caseNotes, setCaseNotes]       = useState<Record<string, string>>({})
  const [confirmModal, setConfirmModal] = useState<{ action: 'approve' | 'deny' } | null>(null)
  const [submitting, setSubmitting]     = useState(false)
  const [toast, setToast]               = useState<string | null>(null)
  const [cases, setCases]             = useState<Case[]>(CASES)
  const loadedAgentRuns               = useRef<Set<string>>(new Set())

  // Fetch case list on mount
  useEffect(() => {
    if (inflightCaseList) return
    inflightCaseList = fetchGeneric<{ cases: Omit<Case, 'agents'>[] }>('jordan', [
      { component: 'CaseworkCaseList', variant: null },
    ])
      .then(res => {
        const raw = (res.visualization as { type: string; data: unknown }[])
          ?.find(v => v.type === 'CaseworkCaseList')?.data as { cases: Omit<Case, 'agents'>[] } | undefined
        if (!raw?.cases?.length) return
        setCases(prev =>
          raw.cases.map(incoming => {
            const existing = prev.find(c => c.id === incoming.id)
            return existing ? { ...existing, ...incoming } : { ...incoming, agents: [] }
          })
        )
      })
      .catch(() => { /* keep dummy data */ })
      .finally(() => { inflightCaseList = null })
  }, [])

  // Fetch agent runs when a case is selected
  useEffect(() => {
    if (!selectedCaseId) return
    if (loadedAgentRuns.current.has(selectedCaseId)) return
    if (inflightAgentRuns[selectedCaseId]) return
    inflightAgentRuns[selectedCaseId] = fetchGeneric<{ caseId: string; agents: AgentRun[]; caseStatus?: string }>('jordan', [
      { component: 'CaseworkAgentRuns', variant: null },
    ], { filters: { caseId: selectedCaseId } })
      .then(res => {
        const raw = (res.visualization as { type: string; data: unknown }[])
          ?.find(v => v.type === 'CaseworkAgentRuns')?.data as { caseId: string; agents: AgentRun[]; caseStatus?: string } | undefined
        if (!raw?.agents?.length) return
        loadedAgentRuns.current.add(selectedCaseId)
        setCases(prev => prev.map(c => c.id === raw.caseId
          ? { ...c, agents: raw.agents, ...(raw.caseStatus ? { status: raw.caseStatus } : {}) }
          : c
        ))
      })
      .catch(() => { /* keep dummy agents */ })
      .finally(() => { delete inflightAgentRuns[selectedCaseId] })
  }, [selectedCaseId])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const list = q
      ? cases.filter(c => c.applicantName.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      : cases
    const ord: Partial<Record<string, number>> = { overdue: 0, critical: 1, warning: 2, info: 3, clear: 4 }
    return [...list].sort((a, b) => {
      const diff = (ord[caseSeverity(a, loadedAgentRuns.current.has(a.id))] ?? 3) - (ord[caseSeverity(b, loadedAgentRuns.current.has(b.id))] ?? 3)
      return diff !== 0 ? diff : daysPending(b.submittedAt) - daysPending(a.submittedAt)
    })
  }, [cases, search])

  const selectedCase  = cases.find(c => c.id === selectedCaseId) ?? null
  const selectedAgent = selectedCase?.agents.find(a => a.key === selectedAgentKey) ?? null
  const days = selectedCase ? daysPending(selectedCase.submittedAt) : 0

  function selectCase(id: string) {
    setSelectedCaseId(id)
    setSelectedAgentKey(null)
    setActionTaken(null)
  }

  function handleAction(type: 'approve' | 'info' | 'deny') {
    if (type === 'approve' || type === 'deny') {
      setConfirmModal({ action: type })
    } else {
      setActionTaken('More information requested')
    }
  }

  async function submitDecision() {
    if (!confirmModal || !selectedCaseId) return
    setSubmitting(true)
    try {
      const notes = caseNotes[selectedCaseId] ?? ''
      const res = await postDecision(selectedCaseId, confirmModal.action, notes)
      const data = (res as unknown as { data: { status: string; caseStatus?: string } }).data
      if (data?.status === 'ok') {
        const label = confirmModal.action === 'approve' ? 'Application approved' : 'Application denied'
        if (data.caseStatus) {
          setCases(prev => prev.map(c => c.id === selectedCaseId ? { ...c, status: data.caseStatus! } : c))
        }
        setActionTaken(label)
        setConfirmModal(null)
        showToast(label)
      }
    } catch {
      showToast('Something went wrong — please try again')
    } finally {
      setSubmitting(false)
    }
  }

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  function handleNoticeSent(sentAt: string) {
    if (!selectedCase) return
    setCases(prev => prev.map(c =>
      c.id !== selectedCase.id ? c : {
        ...c,
        agents: c.agents.map(a =>
          a.key === 'notice'
            ? { ...a, noticeStatus: 'sent' as NoticeStatus, noticeSentAt: sentAt, noticeSentBy: 'Jordan Ellis' }
            : a
        ),
      }
    ))
  }

  return (
    <>
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl">

        <h2 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-1">Casework</h2>
        <p className="text-[12px] text-text-muted mb-5 max-w-2xl">
          Active cases assigned to you, sorted by severity. Select a case to review agent findings — select an agent to read its flags and take action.
        </p>

        <div className="grid grid-cols-[256px_1fr] gap-4 items-start">

          {/* ── Column 1: Case List ── */}
          <div>
            <div className="relative mb-3">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
              <input
                type="text"
                placeholder="Search name or app ID"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border-subtle bg-surface text-text placeholder-text-muted outline-none focus:border-brand transition-colors"
              />
            </div>
            <div className="space-y-2">
              {filtered.map((c, idx) => {
                const sev   = caseSeverity(c, loadedAgentRuns.current.has(c.id))
                const style = SEV_STYLES[sev] ?? SEV_STYLES.info
                const Icon  = style.icon
                const d     = daysPending(c.submittedAt)
                const active = c.id === selectedCaseId
                return (
                  <motion.button
                    key={c.id}
                    onClick={() => selectCase(c.id)}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: idx * 0.05 }}
                    className={`w-full text-left rounded-xl border ${style.border} p-3 transition-all
                      ${active ? `${style.activeBg} ring-1 ring-brand/30` : `${style.bg} hover:opacity-90`}`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <div className={`mt-0.5 flex-shrink-0 ${style.iconCls}`}><Icon className="w-4 h-4" /></div>
                          <span className="text-[12.5px] font-semibold text-text truncate">{c.applicantName}</span>
                        </div>
                        <span className={`flex-shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${style.chip}`}>
                          {style.label}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pl-6">
                        <span className="text-[10px] text-text-muted truncate">{c.id}</span>
                        <span className="flex-shrink-0 text-[9.5px] text-text-muted font-medium">{c.status}</span>
                      </div>
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </div>

          {/* ── Columns 2+3: sticky container ── */}
          <div className="sticky top-16 flex flex-col">

            {/* Top: col2 + col3 side by side */}
            <div className="flex gap-4">

              {/* Column 2 — Agent List */}
              <div className="w-[220px] flex-shrink-0">
                {!selectedCase
                  ? (
                    <div className="rounded-xl border border-border-subtle bg-surface-2 p-5 flex items-center justify-center h-full">
                      <p className="text-xs text-text-subtle text-center">Select a case to view agent runs.</p>
                    </div>
                  ) : (
                    <div>
                      <div className="rounded-xl border border-border-subtle bg-surface p-3 mb-3">
                        <p className="text-[12.5px] font-semibold text-text leading-tight">{selectedCase.applicantName}</p>
                        <p className="text-[10.5px] text-text-muted mt-0.5">{selectedCase.id} · {fmtDate(selectedCase.submittedAt)}</p>
                        <p className="text-[10.5px] text-text-muted">{days} days pending · {selectedCase.status}</p>
                      </div>
                      <div className="space-y-2">
                        {selectedCase.agents.map((agent, idx) => {
                          const Meta   = AGENT_META[agent.key]
                          const Icon   = Meta.icon
                          const active = agent.key === selectedAgentKey
                          const hasDraft = agent.key === 'notice' && agent.noticeStatus === 'draft'
                          return (
                            <motion.button
                              key={agent.key}
                              onClick={() => setSelectedAgentKey(agent.key)}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2, delay: idx * 0.05 }}
                              className={`w-full text-left rounded-xl border p-3 transition-all
                                ${active ? 'border-brand/30 bg-brand/[0.05] ring-1 ring-brand/20' : 'border-border-subtle bg-surface hover:bg-surface-2'}`}
                            >
                              <div className="flex items-center gap-2 mb-0.5">
                                <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${active ? 'text-brand' : 'text-text-muted'}`} />
                                <span className="text-[12px] font-semibold text-text">{Meta.label}</span>
                                {hasDraft && (
                                  <span className="ml-auto text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-brand/10 text-brand">Draft</span>
                                )}
                              </div>
                              <AgentStatusLine agent={agent} />
                              {agent.ranAt && <p className="text-[10px] text-text-muted mt-0.5">{relativeTime(agent.ranAt)}</p>}
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>
                  )
                }
              </div>

              {/* Column 3 — Agent Detail */}
              <div className="flex-1">
                {!selectedAgent
                  ? (
                    <div className="rounded-xl border border-border-subtle bg-surface-2 p-6 flex items-center justify-center h-full">
                      <p className="text-xs text-text-subtle">Select an agent to view its findings.</p>
                    </div>
                  ) : (
                    <div>
                      <div className="rounded-xl border border-border-subtle bg-surface p-4 mb-4">
                        <div className="flex items-center gap-2 mb-0.5">
                          {(() => { const Icon = AGENT_META[selectedAgent.key].icon; return <Icon className="w-4 h-4 text-brand" /> })()}
                          <p className="text-sm font-bold text-text">{selectedAgent.label}</p>
                        </div>
                        <p className="text-xs text-text-muted">{selectedAgent.ranAt ? `${fmtDateTime(selectedAgent.ranAt)} · ${selectedAgent.durationSec}s` : 'Not processed yet'}</p>
                      </div>

                      {selectedAgent.key === 'notice'
                        ? <NoticePanel agent={selectedAgent} onSendSuccess={handleNoticeSent} actionTaken={actionTaken} onAction={handleAction} />
                        : selectedAgent.flags.length === 0
                          ? (
                            <div className="rounded-xl border border-success-200 bg-success-50 p-4 flex items-start gap-3">
                              <CheckCircle2 className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
                              <div>
                                <p className="text-sm font-semibold text-success-800">No flags</p>
                                <p className="text-xs text-success-700 mt-0.5">This agent found no issues with this application.</p>
                              </div>
                            </div>
                          )
                          : [...selectedAgent.flags]
                              .sort((a, b) => ({ critical: 0, warning: 1, info: 2, clear: 3 } as Record<Severity,number>)[a.severity] - ({ critical: 0, warning: 1, info: 2, clear: 3 } as Record<Severity,number>)[b.severity])
                              .map(f => <FlagCard key={f.id} flag={f} />)
                      }
                    </div>
                  )
                }
              </div>
            </div>

            {/* ── Action bar ── */}
            {selectedCase && (() => {
              const st = selectedCase.status ?? ''
              const decided = st.toLowerCase() === 'enrolled' || st.toLowerCase().startsWith('denied')
              return (
                <div className="flex-shrink-0 border-t border-border-subtle pt-4 mt-3">
                  {decided ? (
                    <div className="flex items-center gap-2 text-success-600">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span className="text-sm font-semibold capitalize">{st}</span>
                    </div>
                  ) : actionTaken ? (
                    <div className="flex items-center gap-2 text-success-600">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span className="text-sm font-semibold">{actionTaken}</span>
                    </div>
                  ) : (
                    <>
                      <textarea
                        rows={2}
                        placeholder="Add a caseworker note…"
                        value={selectedCaseId ? (caseNotes[selectedCaseId] ?? '') : ''}
                        onChange={e => selectedCaseId && setCaseNotes(prev => ({ ...prev, [selectedCaseId]: e.target.value }))}
                        className="w-full text-xs leading-relaxed border border-border-subtle rounded-xl px-3 py-2 bg-surface text-text placeholder:text-text-muted resize-none outline-none focus:border-brand transition-colors mb-3"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleAction('approve')}
                          className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-success-600 text-white hover:opacity-90 transition-opacity">
                          Approve
                        </button>
                        <button onClick={() => handleAction('info')}
                          className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-brand text-white hover:opacity-90 transition-opacity">
                          Request Info
                        </button>
                        <button onClick={() => handleAction('deny')}
                          className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-critical-600 text-white hover:opacity-90 transition-opacity">
                          Deny
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )
            })()}

          </div>{/* end col2+3 sticky container */}

        </div>{/* end grid */}

    </div>

    {/* ── Confirm modal ── */}
    {confirmModal && selectedCase && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
        <div className="bg-surface rounded-2xl border border-border-subtle shadow-2xl w-full max-w-sm mx-4 p-6">
          <p className="text-sm font-semibold text-text mb-1">
            {confirmModal.action === 'approve' ? 'Approve application?' : 'Deny application?'}
          </p>
          <p className="text-xs text-text-muted mb-4">
            {selectedCase.applicantName} · {selectedCase.id}
          </p>
          <textarea
            rows={3}
            placeholder="Add a note (optional)…"
            value={caseNotes[selectedCase.id] ?? ''}
            onChange={e => setCaseNotes(prev => ({ ...prev, [selectedCase.id]: e.target.value }))}
            className="w-full text-xs leading-relaxed border border-border-subtle rounded-xl px-3 py-2 bg-surface text-text placeholder:text-text-muted resize-none outline-none focus:border-brand transition-colors mb-4"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setConfirmModal(null)}
              disabled={submitting}
              className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-border-subtle text-text hover:bg-surface-2 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={submitDecision}
              disabled={submitting}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg text-white hover:opacity-90 transition-opacity disabled:opacity-50 ${confirmModal.action === 'approve' ? 'bg-success-600' : 'bg-critical-600'}`}
            >
              {submitting ? 'Submitting…' : (confirmModal.action === 'approve' ? 'Confirm Approve' : 'Confirm Deny')}
            </button>
          </div>
        </div>
      </div>
    )}

    {/* ── Toast ── */}
    {toast && (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-text text-surface text-xs font-medium px-4 py-2.5 rounded-full shadow-lg pointer-events-none">
        {toast}
      </div>
    )}
    </>
  )
}
