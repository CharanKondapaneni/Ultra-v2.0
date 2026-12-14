import { useEffect, useState } from 'react'
import { fetchGeneric } from '@/api/mdhApi'
import LtssActiveCaseload from '@/components/LtssActiveCaseload'
import LtssDenialReasons from '@/components/LtssDenialReasons'
import LtssComplianceRisk from '@/components/LtssComplianceRisk'
import LtssDecisionTrend from '@/components/LtssDecisionTrend'
import LtssNoticeQueue from '@/components/LtssNoticeQueue'
import type { LtssActiveCaseloadData } from '@/components/LtssActiveCaseload'
import type { LtssDenialReasonsData } from '@/components/LtssDenialReasons'
import type { LtssComplianceRiskData } from '@/components/LtssComplianceRisk'
import type { LtssDecisionTrendData } from '@/components/LtssDecisionTrend'
import type { LtssNoticeQueueData } from '@/components/LtssNoticeQueue'

interface PageDataType {
  activeCaseload?: LtssActiveCaseloadData
  denialReasons?: LtssDenialReasonsData
  complianceRisk?: LtssComplianceRiskData
  decisionTrend?: LtssDecisionTrendData
  noticeQueue?: LtssNoticeQueueData
}

const DUMMY: PageDataType = {
  activeCaseload: {
    heading: 'Active Caseload by Status',
    subtitle: 'Where your cases stand right now',
    total: 47,
    statuses: [
      {
        label: 'Pending',
        description: 'No agent flags yet',
        count: 18,
        variant: 'neutral',
      },
      {
        label: 'Needs Attention',
        description: 'Has critical flags — notice not yet sent',
        count: 12,
        variant: 'critical',
      },
      {
        label: 'Notice Sent',
        description: 'Waiting for applicant response',
        count: 8,
        variant: 'warning',
      },
      {
        label: 'Ready to Decide',
        description: 'All documents complete, no flags',
        count: 9,
        variant: 'success',
      },
    ],
  },
  denialReasons: {
    heading: 'Why Applications Are Being Denied',
    subtitle: 'Last 90 days · 484 denials total',
    reasons: [
      { label: 'Missing functional assessment', pct: 34, count: 165 },
      { label: 'Income mismatch',               pct: 22, count: 106 },
      { label: 'Stale documentation',           pct: 18, count:  87 },
      { label: 'Level of care not met',         pct: 14, count:  68 },
      { label: 'Duplicate application',         pct:  7, count:  34 },
      { label: 'Other / administrative',        pct:  5, count:  24 },
    ],
  },
  complianceRisk: {
    heading: 'Compliance Risk — Active Pipeline',
    subtitle: '1,874 applications currently pending',
    total: 1874,
    segments: [
      { label: 'Clean (no flags)',        count: 1102, color: 'clean'    },
      { label: 'Has warnings',            count:  489, color: 'warning'  },
      { label: 'Has critical flags',      count:  201, color: 'critical' },
      { label: 'Past 90-day deadline',    count:   82, color: 'overdue'  },
    ],
  },
  decisionTrend: {
    heading: 'Time-to-Decision Trend',
    subtitle: 'Average days from application to decision · last 12 weeks',
    targetDays: 45,
    weeks: [
      { week: 'W1',  avgDays: 52 },
      { week: 'W2',  avgDays: 49 },
      { week: 'W3',  avgDays: 54 },
      { week: 'W4',  avgDays: 51 },
      { week: 'W5',  avgDays: 48 },
      { week: 'W6',  avgDays: 61 },
      { week: 'W7',  avgDays: 58 },
      { week: 'W8',  avgDays: 55 },
      { week: 'W9',  avgDays: 50 },
      { week: 'W10', avgDays: 47 },
      { week: 'W11', avgDays: 44 },
      { week: 'W12', avgDays: 43 },
    ],
  },
  noticeQueue: {
    heading: 'My Notice Queue',
    subtitle: 'Where each notice sits in the loop',
    drafts: 7,
    sent: 11,
    responded: 4,
  },
}

let inflightRequest: Promise<PageDataType | null> | null = null

function fetchPageData(): Promise<PageDataType | null> {
  if (inflightRequest) return inflightRequest
  inflightRequest = fetchGeneric<PageDataType>('jordan', [
    { component: 'LtssActiveCaseload', variant: null },
    { component: 'LtssDenialReasons', variant: null },
    { component: 'LtssComplianceRisk', variant: null },
    { component: 'LtssDecisionTrend', variant: null },
    { component: 'LtssNoticeQueue', variant: null },
  ])
    .then(res => {
      const raw = (res.visualization as { type: string; data: unknown }[])
        ?.reduce((acc, v) => {
          if (v.type === 'LtssActiveCaseload') acc.activeCaseload = v.data as LtssActiveCaseloadData
          if (v.type === 'LtssDenialReasons') acc.denialReasons = v.data as LtssDenialReasonsData
          if (v.type === 'LtssComplianceRisk') acc.complianceRisk = v.data as LtssComplianceRiskData
          if (v.type === 'LtssDecisionTrend') acc.decisionTrend = v.data as LtssDecisionTrendData
          if (v.type === 'LtssNoticeQueue') acc.noticeQueue = v.data as LtssNoticeQueueData
          return acc
        }, {} as PageDataType)
      return raw ?? null
    })
    .catch(() => null)
    .finally(() => { inflightRequest = null })
  return inflightRequest
}

export default function LtssIntelligencePage() {
  const [data, setData] = useState<PageDataType>(DUMMY)

  useEffect(() => { fetchPageData().then(d => { if (d) setData(d) }) }, [])

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {data.activeCaseload && <LtssActiveCaseload data={data.activeCaseload} />}
        {data.denialReasons && <LtssDenialReasons data={data.denialReasons} />}
      </div>
      {data.complianceRisk && <LtssComplianceRisk data={data.complianceRisk} />}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {data.decisionTrend && <LtssDecisionTrend data={data.decisionTrend} />}
        {data.noticeQueue && <LtssNoticeQueue data={data.noticeQueue} />}
      </div>
    </div>
  )
}
