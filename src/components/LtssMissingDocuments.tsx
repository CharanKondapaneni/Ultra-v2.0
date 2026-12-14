import { motion } from 'framer-motion'
import { FileWarning } from 'lucide-react'
import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface MissingDocument {
  label: string
  count: number
  affectedPrograms?: string[]
}

export interface LtssMissingDocumentsData {
  documents: MissingDocument[]
  heading?: string
  subtitle?: string
}

export default function LtssMissingDocuments({ data }: { data: LtssMissingDocumentsData }) {
  const sorted = [...data.documents].sort((a, b) => b.count - a.count)
  const max = sorted[0]?.count ?? 1

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'Most Common Missing Documents'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-5">{data.subtitle}</p>}

      <div className="space-y-3.5">
        {sorted.map((doc, i) => {
          const pct = (doc.count / max) * 100
          return (
            <div key={doc.label}>
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-start gap-1.5 min-w-0">
                  <FileWarning className="w-3.5 h-3.5 text-warning-500 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-text leading-snug">{doc.label}</p>
                    {doc.affectedPrograms && (
                      <p className="text-[10px] text-text-subtle mt-0.5">{doc.affectedPrograms.join(' · ')}</p>
                    )}
                  </div>
                </div>
                <span className="text-[14px] font-bold text-warning-700 tabular-nums flex-shrink-0">{doc.count}</span>
              </div>
              <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.65, delay: i * 0.08, ease: 'easeOut' }}
                  className="h-full rounded-full bg-warning-400"
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
