import { useMemo, useState } from 'react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'
import {
  VIEW_W, VIEW_H, seeded, rectAt, useOrbit, renderSolids, pinLabel, OrbitControls, LABEL_GREEN,
  type SiteBuilding, type SiteTank, type PlanRect,
} from './site3d'

/**
 * A head count drawn on a simple 3D model of the site. Green clusters are people found by their
 * badges at each assembly point; blue dots in the blue areas are people the network found outside
 * badge range. "Badges only" hides what the network found; "Health checks: On" shows the people who
 * need a second check in amber. Drag to orbit.
 */

export type { SiteBuilding, SiteTank }
export interface AssemblyPoint { label: string; count: number; x: number; y: number }
export interface OutsideArea extends PlanRect { dots: number }

export interface SiteHeadCount3DProps {
  title: string
  ground: { w: number; d: number }
  pad: PlanRect
  roads: PlanRect[]
  buildings: SiteBuilding[]
  tanks: SiteTank[]
  assembly: AssemblyPoint[]
  outside: OutsideArea[]
  /** Totals for the summary line. */
  onSite: number
  foundByNetwork: number
  secondCheck: number
}

const fmt = (n: number) => n.toLocaleString('en-US')
const GREEN = '#3f9e6f'
const BLUE = '#3a6db3'
const AMBER = '#c99a2e'

export default function SiteHeadCount3D(props: SiteHeadCount3DProps) {
  const { title, ground, pad, roads, buildings, tanks, assembly, outside, onSite, foundByNetwork, secondCheck } = props
  const { project, depth, poly, scale, pitch, zoomIn, zoomOut, handlers } = useOrbit()
  const [labels, setLabels] = useState(true)
  const [withNetwork, setWithNetwork] = useState(true)
  const [health, setHealth] = useState(false)

  const clusters = useMemo(() => assembly.map((a, i) => {
    const rand = seeded(11 + i * 7)
    const n = Math.max(12, Math.round(a.count / 20))
    return Array.from({ length: n }, () => {
      const ang = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * 1.8
      return { x: a.x + Math.cos(ang) * r, y: a.y + Math.sin(ang) * r * 0.8, flagged: rand() < 0.06 }
    })
  }), [assembly])
  const outsideDots = useMemo(() => outside.map((o, i) => {
    const rand = seeded(97 + i * 13)
    return Array.from({ length: o.dots }, () => ({ x: o.x + 0.5 + rand() * (o.w - 1), y: o.y + 0.5 + rand() * (o.d - 1), flagged: rand() < 0.15 }))
  }), [outside])

  const badges = assembly.reduce((s, a) => s + a.count, 0)
  const summary = withNetwork
    ? <>Badges found {fmt(badges)} people at the assembly points. <span style={{ color: BLUE }}>The network</span> found {fmt(foundByNetwork)} more outside badge range.</>
    : <>Badges found {fmt(badges)} people at the assembly points. {fmt(onSite - badges)} people are not yet found.</>

  const toggleBtn = (active: boolean, onClick: () => void, text: string) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="px-2.5 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer transition-colors"
      style={active ? { background: '#1f4f5c', color: 'white' } : { color: 'var(--color-text-muted)' }}
    >
      {text}
    </button>
  )

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-2">{title}</h3>
      <OrbitControls labels={labels} onLabels={() => setLabels(l => !l)} zoomIn={zoomIn} zoomOut={zoomOut} />

      <div className="rounded-xl overflow-hidden" style={{ background: '#eef2f6' }}>
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="w-full h-auto block select-none touch-none" style={{ cursor: 'grab' }}
          {...handlers} role="img" aria-label={title}>
          <polygon points={poly(rectAt({ x: -ground.w / 2, y: -ground.d / 2, ...ground }))} fill="#dfe5ec" />
          <polygon points={poly(rectAt(pad))} fill="#f6e7d6" />
          {roads.map((r, i) => <polygon key={i} points={poly(rectAt(r, 0.01))} fill="#d3d9e0" />)}

          {outside.map((o, i) => (
            <polygon key={`o${i}`} points={poly(rectAt(o, 0.01))} fill={withNetwork ? '#cfe0f5' : '#dde4ec'} opacity={withNetwork ? 0.9 : 0.6} />
          ))}
          {withNetwork && outsideDots.flatMap((dots, i) => dots.map((p, k) => {
            const [x, y] = project([p.x, p.y, 0.05])
            return <circle key={`od${i}-${k}`} cx={x} cy={y} r={1.6} fill={health && p.flagged ? AMBER : BLUE} />
          }))}

          {assembly.map((a, i) => {
            const [ax, ay] = project([a.x, a.y, 0])
            return (
              <g key={`a${i}`}>
                <ellipse cx={ax} cy={ay} rx={2.3 * scale} ry={2.3 * scale * Math.sin(pitch) * 0.95} fill="#cfe9da" opacity={0.85} />
                {clusters[i].map((p, k) => {
                  const [x, y] = project([p.x, p.y, 0.05])
                  return <circle key={k} cx={x} cy={y} r={1.5} fill={health && p.flagged ? AMBER : GREEN} />
                })}
              </g>
            )
          })}

          {renderSolids(project, depth, buildings, tanks)}

          {labels && assembly.map((a, i) => pinLabel(project, `l${i}`, [a.x, a.y, 1.6], `${a.label}: ${fmt(a.count)}`, LABEL_GREEN))}
        </svg>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 mt-2.5 rounded-full border border-border-subtle bg-surface-2 p-1">
        {toggleBtn(!withNetwork, () => setWithNetwork(false), 'Badges only')}
        {toggleBtn(withNetwork, () => setWithNetwork(true), 'Badges and the network')}
        <span className="text-[10.5px] text-text-muted px-2">Health checks</span>
        {toggleBtn(!health, () => setHealth(false), 'Off')}
        {toggleBtn(health, () => setHealth(true), 'On')}
      </div>

      <p className="text-[12px] text-text-muted mt-2">
        {summary}
        {health && <> <span style={{ color: TONES.warning.fg }}>{fmt(secondCheck)} people needed a second check</span>, shown in amber.</>}
      </p>
    </div>
  )
}
