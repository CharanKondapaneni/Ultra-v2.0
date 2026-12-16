interface SourceColor {
  dot: string
  text: string
}

const sourceColors: Record<string, SourceColor | undefined> = {
  'UiPath':                             { dot: 'bg-warning-400',    text: 'text-text-muted' },
  'Salesforce Data Cloud':              { dot: 'bg-info-400',       text: 'text-text-muted' },
  'Salesforce Einstein':                { dot: 'bg-category4-400',  text: 'text-text-muted' },
  'Salesforce AgentForce':              { dot: 'bg-category5-400',  text: 'text-text-muted' },
  'Salesforce AgentForce & Einstein':   { dot: 'bg-category5-400',  text: 'text-text-muted' },
  'Genesys Cloud':                      { dot: 'bg-success-400',    text: 'text-text-muted' },
  'Web & Mobile Behavioral Analytics':  { dot: 'bg-warning-400',    text: 'text-text-muted' },
  'Voice of Member / NPS':              { dot: 'bg-category3-400',  text: 'text-text-muted' },
  'Fraud & Risk Signal Feed':           { dot: 'bg-critical-400',   text: 'text-text-muted' },
  'All connected sources':              { dot: 'bg-text-subtle',    text: 'text-text-muted' },
}

const defaultColor: SourceColor = { dot: 'bg-text-subtle', text: 'text-text-muted' }
const memberCrmColor: SourceColor = { dot: 'bg-category2-400', text: 'text-text-muted' }

/**
 * Dot colour by the kind of data source (source_chips category): sources of the same kind share a
 * colour; an unknown or empty kind gets a neutral dot.
 */
const categoryDots: Record<string, string> = {
  rtls: '#e8834f',
  location: '#e8834f',
  network: '#5b8fd9',
  private_network: '#3f9e8f',
  certificate: '#8b7fe0',
  permit: '#8b7fe0',
  workflow: '#8b7fe0',
  sensor: '#3fae7a',
  maintenance: '#d4a23a',
}
const neutralDot = 'var(--color-text-subtle)'

export interface SourceBadgeProps {
  source?: string
  /** When given (even empty), the source shows as a category pill. */
  category?: string | null
}

export default function SourceBadge({ source, category }: SourceBadgeProps) {
  if (category !== undefined) {
    const dot = (category && categoryDots[category.toLowerCase()]) || neutralDot
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-medium text-text-muted bg-surface-2 border border-border-subtle">
        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: dot }} />
        {source}
      </span>
    )
  }

  const colors =
    (source ? sourceColors[source] : undefined) ||
    (source?.endsWith(' Member CRM') ? memberCrmColor : defaultColor)

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-medium ${colors.text} bg-surface-2 border border-border-subtle/60`}>
      <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
      {source}
    </span>
  )
}
