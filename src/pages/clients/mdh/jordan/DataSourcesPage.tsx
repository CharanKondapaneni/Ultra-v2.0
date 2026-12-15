import { useEffect, useState } from 'react'
import { fetchGeneric } from '@/api/mdhApi'
import DataSourcesGrid from '@/components/DataSourcesGrid'
import type { DataSourcesGridData } from '@/components/DataSourcesGrid'

type PageDataType = DataSourcesGridData

const DUMMY: PageDataType = {
  heading: 'Connected Data Sources',
  subtitle: '8 integrations powering the LTSS AI intelligence layer',
  sources: [
    {
      id: 'mmis',
      name: 'MMIS — Medicaid Management',
      description: 'Eligibility determinations, claims history, and enrollment records for all LTSS applicants.',
      icon: 'database',
      status: 'connected',
      lastSync: new Date(Date.now() - 4 * 60_000).toISOString(),
      recordCount: 2_410_000,
    },
    {
      id: 'ies',
      name: 'IES — Integrated Eligibility',
      description: 'Income, assets, and household composition data pulled from the state eligibility system.',
      icon: 'users',
      status: 'connected',
      lastSync: new Date(Date.now() - 11 * 60_000).toISOString(),
      recordCount: 1_830_000,
    },
    {
      id: 'ltss-cms',
      name: 'LTSS Case Management System',
      description: 'Service plans, care coordinator notes, and level-of-care assessments for active waiver participants.',
      icon: 'file-text',
      status: 'connected',
      lastSync: new Date(Date.now() - 7 * 60_000).toISOString(),
      recordCount: 47_200,
    },
    {
      id: 'interrai',
      name: 'interRAI Functional Assessment',
      description: 'Standardized functional and cognitive assessment scores used to determine LTSS level of care.',
      icon: 'brain',
      status: 'connected',
      lastSync: new Date(Date.now() - 22 * 60_000).toISOString(),
      recordCount: 38_900,
    },
    {
      id: 'dhs-identity',
      name: 'DHS Identity Verification',
      description: 'State identity and residency verification records to validate applicant information.',
      icon: 'shield-check',
      status: 'connected',
      lastSync: new Date(Date.now() - 15 * 60_000).toISOString(),
      recordCount: 5_200_000,
    },
    {
      id: 'ssa',
      name: 'SSA — Social Security Administration',
      description: 'SSI/SSDI benefit amounts and Medicare enrollment status for income verification.',
      icon: 'trending-up',
      status: 'partial',
      statusLabel: 'Partial sync',
      lastSync: new Date(Date.now() - 3 * 60 * 60_000).toISOString(),
      recordCount: 920_000,
    },
    {
      id: 'irs-dex',
      name: 'IRS Data Exchange',
      description: 'Federal tax transcript data used to cross-check reported income and asset values.',
      icon: 'shield',
      status: 'partial',
      statusLabel: 'Delayed',
      lastSync: new Date(Date.now() - 8 * 60 * 60_000).toISOString(),
      recordCount: null,
    },
    {
      id: 'enotify',
      name: 'eNotify — Notice Delivery',
      description: 'Tracks notice issuance, delivery confirmation, and applicant response status across all LTSS cases.',
      icon: 'message-circle',
      status: 'connected',
      lastSync: new Date(Date.now() - 2 * 60_000).toISOString(),
      recordCount: 184_000,
    },
  ],
}

let inflightRequest: Promise<PageDataType | null> | null = null

function fetchPageData(): Promise<PageDataType | null> {
  if (inflightRequest) return inflightRequest
  inflightRequest = fetchGeneric<PageDataType>('jordan', [{ component: 'DataSourcesGrid', variant: null }])
    .then(res => {
      const raw = (res.visualization as { type: string; data: unknown }[])
        ?.find(v => v.type === 'DataSourcesGrid')?.data as PageDataType | undefined
      return raw ?? null
    })
    .catch(() => null)
    .finally(() => { inflightRequest = null })
  return inflightRequest
}

export default function DataSourcesPage() {
  const [data, setData] = useState<PageDataType>(DUMMY)

  useEffect(() => { fetchPageData().then(d => { if (d) setData(d) }) }, [])

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl">
      <DataSourcesGrid data={data} />
    </div>
  )
}
