import { useId } from 'react'
import { ArrowRight } from 'lucide-react'
import type { SiteSituationMapComponent } from '@/api/halvoraAsk'

/**
 * site_situation_map: a plan of the site (zones as boxes, issue shapes on top, a numbered badge on
 * each issue's first shape) beside the numbered list of issues, with a summary line underneath.
 * Every position and size is in the site's own unit, from its top-left corner, so the plan is an
 * SVG whose viewBox is the site's width × height. Clicking an issue line or one of its shapes asks
 * that issue's follow-up question (chipText, else its label).
 */

type Issue = NonNullable<SiteSituationMapComponent['issues']>[number]
type Shape = NonNullable<SiteSituationMapComponent['shapes']>[number]

const SEVERITY_COLOR: Record<string, string> = {
  critical: 'var(--color-critical)',
  warning: 'var(--color-warning)',
  info: 'var(--color-info)',
}
const severityColor = (s: string | null | undefined) => SEVERITY_COLOR[s ?? ''] ?? 'var(--color-text-muted)'

const n = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

/** Top-right corner of a shape, where its issue's badge sits. */
function badgeAnchor(s: Shape): [number, number] {
  switch (s.shape) {
    case 'circle': {
      const r = n(s.radius)
      return [n(s.positionX) + r * 0.75, n(s.positionY) - r * 0.75]
    }
    case 'polygon':
    case 'line': {
      const pts = s.vertices ?? []
      if (pts.length === 0) return [n(s.positionX), n(s.positionY)]
      return [Math.max(...pts.map(p => n(p.positionX))), Math.min(...pts.map(p => n(p.positionY)))]
    }
    default:
      return [n(s.positionX) + n(s.width), n(s.positionY)]
  }
}

function ShapeMark({ shape, color, unit, peopleFill }: { shape: Shape; color: string; unit: number; peopleFill: string }) {
  const cat = shape.category ?? ''
  const sw = unit * 0.25
  const dashed = { strokeDasharray: `${unit * 0.8} ${unit * 0.5}` }

  // Fill and stroke by what the shape represents; no category → its issue's severity colour
  let fill = `color-mix(in srgb, ${color} 16%, transparent)`
  let stroke = color
  let extra: Record<string, unknown> = {}
  switch (cat) {
    case 'affected_area':
      fill = peopleFill
      extra = dashed
      break
    case 'hazard_area':
      fill = 'color-mix(in srgb, var(--color-warning) 18%, transparent)'
      stroke = 'var(--color-warning)'
      extra = dashed
      break
    case 'boundary':
      fill = 'none'
      extra = dashed
      break
    case 'route':
      fill = 'none'
      extra = { strokeDasharray: `${unit * 0.6} ${unit * 0.4}` }
      break
    case 'equipment':
    case 'asset':
    case 'vehicle':
      fill = 'var(--color-surface)'
      break
    case 'sensor':
      fill = 'var(--color-surface)'
      break
    case 'person':
      fill = color
      stroke = 'none'
      break
    case 'flagged_person':
      fill = 'var(--color-surface)'
      break
  }
  const common = { fill, stroke, strokeWidth: sw, ...extra }

  switch (shape.shape) {
    case 'circle':
      return <circle cx={n(shape.positionX)} cy={n(shape.positionY)} r={n(shape.radius)} {...common} />
    case 'pill': {
      const h = n(shape.height)
      return <rect x={n(shape.positionX)} y={n(shape.positionY)} width={n(shape.width)} height={h} rx={h / 2} {...common} />
    }
    case 'polygon':
      return <polygon points={(shape.vertices ?? []).map(p => `${n(p.positionX)},${n(p.positionY)}`).join(' ')} {...common} />
    case 'line':
      return <polyline points={(shape.vertices ?? []).map(p => `${n(p.positionX)},${n(p.positionY)}`).join(' ')} {...common} fill="none" />
    default:
      return <rect x={n(shape.positionX)} y={n(shape.positionY)} width={n(shape.width)} height={n(shape.height)} rx={unit * 0.4} {...common} />
  }
}

export interface SiteSituationMapProps {
  data: SiteSituationMapComponent
  onAsk: (question: string) => void
}

export default function SiteSituationMap({ data, onAsk }: SiteSituationMapProps) {
  const peopleId = `site-people-${useId().replace(/:/g, '')}`
  const width = n(data.site?.width) || 100
  const height = n(data.site?.height) || 60
  const unit = Math.max(width, height) / 100 // 1% of the plan, for strokes, text and badges
  const issues = data.issues ?? []
  const shapes = data.shapes ?? []
  const zones = data.zones ?? []
  const issueById = new Map(issues.map(i => [i.id, i]))
  const serial = (i: Issue, idx: number) => (i.serialNumber ?? idx + 1)
  const ask = (i: Issue | undefined) => {
    const q = i?.chipText?.trim() || i?.label?.trim()
    if (q) onAsk(q)
  }

  const showPlan = data.variant !== 'list'
  const showList = data.variant !== 'plan'

  // Badge on each issue's first shape
  const firstShape = new Map<string, Shape>()
  for (const s of shapes) if (s.issueId && !firstShape.has(s.issueId)) firstShape.set(s.issueId, s)

  return (
    <div className="rounded-2xl border border-border/70 bg-surface p-4 sm:p-5" style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.06)' }}>
      {data.heading && <h3 className="text-[15px] font-bold text-text mb-3">{data.heading}</h3>}

      <div className={`grid gap-4 ${showPlan && showList ? 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}`}>
        {showPlan && (
          <div className="rounded-xl bg-surface-2 border border-border-subtle p-4 sm:p-6">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto block rounded-lg bg-surface border border-border-subtle"
              role="img"
              aria-label={data.site?.label ?? 'Site plan'}
            >
              <defs>
                <pattern id={peopleId} patternUnits="userSpaceOnUse" width={unit * 1.6} height={unit * 1.6}>
                  <rect width={unit * 1.6} height={unit * 1.6} fill="color-mix(in srgb, var(--color-critical) 10%, transparent)" />
                  <circle cx={unit * 0.8} cy={unit * 0.8} r={unit * 0.28} fill="var(--color-critical)" opacity={0.7} />
                </pattern>
              </defs>

              {zones.map(z => (
                <g key={z.id}>
                  <rect
                    x={n(z.positionX)} y={n(z.positionY)} width={n(z.width)} height={n(z.height)}
                    rx={unit * 0.4}
                    fill="var(--color-surface-2)" stroke="var(--color-border)" strokeWidth={unit * 0.15}
                  />
                  {z.label && (
                    <text
                      x={n(z.positionX) + unit * 0.9} y={n(z.positionY) + n(z.height) - unit * 1}
                      fontSize={unit * 2} fontWeight={600} fill="var(--color-text-subtle)"
                    >
                      {z.label}
                    </text>
                  )}
                </g>
              ))}

              {shapes.map(s => {
                const issue = s.issueId ? issueById.get(s.issueId) : undefined
                const color = severityColor(issue?.severity)
                return (
                  <g
                    key={s.id}
                    onClick={issue ? () => ask(issue) : undefined}
                    style={{ cursor: issue ? 'pointer' : 'default' }}
                  >
                    {issue && <title>{issue.label ?? ''}</title>}
                    <ShapeMark shape={s} color={color} unit={unit} peopleFill={`url(#${peopleId})`} />
                  </g>
                )
              })}

              {issues.map((i, idx) => {
                const s = firstShape.get(i.id)
                if (!s) return null
                const [bx, by] = badgeAnchor(s)
                const r = unit * 2
                return (
                  <g key={`badge-${i.id}`} onClick={() => ask(i)} style={{ cursor: 'pointer' }}>
                    <circle cx={bx} cy={by} r={r} fill={severityColor(i.severity)} stroke="var(--color-surface)" strokeWidth={unit * 0.35} />
                    <text x={bx} y={by} textAnchor="middle" dominantBaseline="central" fontSize={unit * 2.2} fontWeight={700} fill="#fff">
                      {serial(i, idx)}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        )}

        {showList && (
          <div className="flex flex-col gap-2">
            {issues.map((i, idx) => {
              const color = severityColor(i.severity)
              return (
                <button
                  key={i.id}
                  type="button"
                  onClick={() => ask(i)}
                  className="group flex items-start gap-2.5 w-full text-left rounded-2xl border bg-surface px-3 py-2 hover:bg-surface-2 transition-colors cursor-pointer"
                  style={{ borderColor: `color-mix(in srgb, ${color} 45%, transparent)`, borderLeft: `3px solid ${color}` }}
                >
                  <span
                    className="flex-shrink-0 w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center mt-px"
                    style={{ background: color }}
                  >
                    {serial(i, idx)}
                  </span>
                  <span className="flex-1 text-[12px] font-semibold text-text leading-snug">{i.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-text-subtle group-hover:text-brand flex-shrink-0 mt-0.5" />
                </button>
              )
            })}
            {issues.length > 0 && <p className="text-[11px] text-text-subtle pl-1">Press a line to ask about it.</p>}
          </div>
        )}
      </div>

      {data.summary && <p className="text-[12px] text-text-muted mt-3">{data.summary}</p>}
    </div>
  )
}
