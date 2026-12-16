import { useMemo, useState } from 'react'
import { TONES, CARD_CLASS, CARD_STYLE, type Tone } from './tone'
import {
  VIEW_W, VIEW_H, seeded, rectAt, useOrbit, renderSolids, pinLabel, OrbitControls, LABEL_PLAIN, LABEL_ROSE,
  type SiteBuilding, type SiteTank, type PlanRect,
} from './site3d'

/**
 * Tagged vehicles on a simple 3D model of the site, with the gas areas shaded blue. Each vehicle is
 * a dot spread along the roads; the machine that entered a gas area without a work permit is rose,
 * with a ring and a label. Number tiles and a summary sit under the picture. Drag to orbit.
 */

export interface SiteVehicles3DProps {
  title: string
  ground: { w: number; d: number }
  pad: PlanRect
  roads: PlanRect[]
  gasAreas: PlanRect[]
  buildings: SiteBuilding[]
  tanks: SiteTank[]
  /** Labels for areas that are not a building (e.g. the storage tanks). */
  areaLabels?: { label: string; x: number; y: number; z: number }[]
  /** Vehicle dots drawn along the roads (a picture of the traffic, not one dot per vehicle). */
  vehicleDots: number
  flagged: { label: string; x: number; y: number }
  tiles: { value: string; label: string; tone: Tone }[]
  summary: string
}

const VEHICLE = '#2f6f6a'

export default function SiteVehicles3D(props: SiteVehicles3DProps) {
  const { title, ground, pad, roads, gasAreas, buildings, tanks, areaLabels = [], vehicleDots, flagged, tiles, summary } = props
  const { project, depth, poly, zoomIn, zoomOut, handlers } = useOrbit()
  const [labels, setLabels] = useState(true)

  // Vehicles spread along the roads, more where roads are longer
  const vehicles = useMemo(() => {
    const rand = seeded(29)
    const total = roads.reduce((s, r) => s + Math.max(r.w, r.d), 0)
    return roads.flatMap(r => {
      const n = Math.round((vehicleDots * Math.max(r.w, r.d)) / total)
      return Array.from({ length: n }, () => ({ x: r.x + rand() * r.w, y: r.y + rand() * r.d }))
    })
  }, [roads, vehicleDots])

  const [fx, fy] = project([flagged.x, flagged.y, 0.05])

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-2">{title}</h3>
      <OrbitControls labels={labels} onLabels={() => setLabels(l => !l)} zoomIn={zoomIn} zoomOut={zoomOut} />

      <div className="rounded-xl overflow-hidden" style={{ background: '#eef2f6' }}>
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="w-full h-auto block select-none touch-none" style={{ cursor: 'grab' }}
          {...handlers} role="img" aria-label={title}>
          <polygon points={poly(rectAt({ x: -ground.w / 2, y: -ground.d / 2, ...ground }))} fill="#dfe5ec" />
          <polygon points={poly(rectAt(pad))} fill="#f6e7d6" />
          {gasAreas.map((g, i) => <polygon key={`g${i}`} points={poly(rectAt(g, 0.005))} fill="#cfe0f5" opacity={0.9} />)}
          {roads.map((r, i) => <polygon key={`r${i}`} points={poly(rectAt(r, 0.01))} fill="#d3d9e0" />)}

          {vehicles.map((v, i) => {
            const [x, y] = project([v.x, v.y, 0.05])
            return <rect key={i} x={x - 1.6} y={y - 1.2} width={3.2} height={2.4} rx={0.8} fill={VEHICLE} />
          })}

          {renderSolids(project, depth, buildings, tanks)}

          {/* The machine with no work permit */}
          <circle cx={fx} cy={fy} r={9} fill="none" stroke={TONES.critical.fg} strokeWidth={1.2} opacity={0.5}>
            <animate attributeName="r" values="6;11;6" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.7;0.1;0.7" dur="2s" repeatCount="indefinite" />
          </circle>
          <rect x={fx - 2.6} y={fy - 2} width={5.2} height={4} rx={1} fill={TONES.critical.fg} />

          {labels && (
            <>
              {buildings.filter(b => b.label).map((b, i) =>
                pinLabel(project, `b${i}`, [b.x + b.w / 2, b.y + b.d / 2, b.h + (b.chimney ? 2.4 : 0.6)], b.label!, LABEL_PLAIN))}
              {areaLabels.map((a, i) => pinLabel(project, `a${i}`, [a.x, a.y, a.z], a.label, LABEL_PLAIN))}
              {pinLabel(project, 'flagged', [flagged.x, flagged.y, 3.2], flagged.label, LABEL_ROSE)}
            </>
          )}
        </svg>
      </div>

      <div className="grid gap-2.5 mt-2.5" style={{ gridTemplateColumns: `repeat(${Math.max(tiles.length, 1)}, minmax(0, 1fr))` }}>
        {tiles.map(t => (
          <div key={t.label} className="rounded-xl px-3.5 py-3" style={{ background: TONES[t.tone].bg }}>
            <div className="text-2xl font-bold leading-tight" style={{ color: TONES[t.tone].fg }}>{t.value}</div>
            <div className="text-[11px] mt-1" style={{ color: TONES[t.tone].fg }}>{t.label}</div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-text-muted mt-2.5">{summary}</p>
    </div>
  )
}
