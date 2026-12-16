import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'

/**
 * Shared pieces for the Halvora 3D site pictures, drawn in SVG with a simple projection (no 3D
 * library). Plan units: x to the right, y away from the viewer, z up.
 */

export type Vec = [number, number, number]
export type Project = (p: Vec) => [number, number]

export interface SiteBuilding { x: number; y: number; w: number; d: number; h: number; chimney?: boolean; label?: string }
export interface SiteTank { x: number; y: number; r: number; h: number }
export interface PlanRect { x: number; y: number; w: number; d: number }

export const VIEW_W = 800
export const VIEW_H = 300

export function hull(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo: [number, number][] = []
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q) }
  const up: [number, number][] = []
  for (const q of [...p].reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q) }
  return [...lo.slice(0, -1), ...up.slice(0, -1)]
}

/** Fixed pseudo-random numbers, so a picture is the same on every render. */
export function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

export const rectAt = (r: PlanRect, z = 0): Vec[] =>
  [[r.x, r.y, z], [r.x + r.w, r.y, z], [r.x + r.w, r.y + r.d, z], [r.x, r.y + r.d, z]]

/** Orbit (drag), zoom and the projection for a site picture seen from a fixed height. */
export function useOrbit(initialYaw = -0.35, pitchDeg = 38, baseScale = 11.5, centreY = 0.55) {
  const [yaw, setYaw] = useState(initialYaw)
  const [zoom, setZoom] = useState(1)
  const drag = useRef<{ x: number; yaw: number } | null>(null)
  const pitch = (pitchDeg * Math.PI) / 180
  const scale = baseScale * zoom

  const project = useMemo<Project>(() => {
    const ca = Math.cos(yaw), sa = Math.sin(yaw), ce = Math.cos(pitch), se = Math.sin(pitch)
    return ([x, y, z]) => {
      const xr = x * ca - y * sa
      const yr = x * sa + y * ca
      return [VIEW_W / 2 + scale * xr, VIEW_H * centreY - scale * (z * ce + yr * se)]
    }
  }, [yaw, pitch, scale, centreY])

  /** Distance away from the viewer: larger is further. */
  const depth = (x: number, y: number) => x * Math.sin(yaw) + y * Math.cos(yaw)
  const poly = (pts: Vec[]) => pts.map(p => project(p).map(v => v.toFixed(1)).join(',')).join(' ')

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
      drag.current = { x: e.clientX, yaw }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
      if (drag.current) setYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.01)
    },
    onPointerUp: () => { drag.current = null },
    onPointerLeave: () => { drag.current = null },
  }

  return { project, depth, poly, scale, pitch, zoomIn: () => setZoom(z => Math.min(1.8, z + 0.15)), zoomOut: () => setZoom(z => Math.max(0.6, z - 0.15)), handlers }
}

/** Buildings and tanks, drawn far to near so nearer ones cover further ones. */
export function renderSolids(project: Project, depth: (x: number, y: number) => number, buildings: SiteBuilding[], tanks: SiteTank[]): ReactNode[] {
  const poly = (pts: Vec[]) => pts.map(p => project(p).map(v => v.toFixed(1)).join(',')).join(' ')
  const hullOf = (pts: Vec[]) => hull(pts.map(project)).map(p => p.join(',')).join(' ')
  const items = [
    ...buildings.map((b, i) => ({ kind: 'b' as const, i, d: depth(b.x + b.w / 2, b.y + b.d / 2) })),
    ...tanks.map((t, i) => ({ kind: 't' as const, i, d: depth(t.x, t.y) })),
  ].sort((a, b) => b.d - a.d)

  return items.map(s => {
    if (s.kind === 'b') {
      const b = buildings[s.i]
      const corners: Vec[] = []
      for (const dx of [0, b.w]) for (const dy of [0, b.d]) for (const dz of [0, b.h]) corners.push([b.x + dx, b.y + dy, dz])
      const cx = b.x + b.w * 0.3, cy = b.y + b.d * 0.5
      const chimney: Vec[] = []
      for (const dx of [0, 0.6]) for (const dy of [0, 0.6]) for (const z of [b.h, b.h + 2]) chimney.push([cx + dx, cy + dy, z])
      return (
        <g key={`b${s.i}`}>
          <polygon points={hullOf(corners)} fill="#9aa3ad" />
          <polygon points={poly(rectAt(b, b.h))} fill="#c3c9d0" />
          {b.chimney && <polygon points={hullOf(chimney)} fill="#8a939d" />}
        </g>
      )
    }
    const t = tanks[s.i]
    const ring = (z: number): Vec[] => Array.from({ length: 28 }, (_, k) => [t.x + t.r * Math.cos((k / 28) * Math.PI * 2), t.y + t.r * Math.sin((k / 28) * Math.PI * 2), z])
    return (
      <g key={`t${s.i}`}>
        <polygon points={hullOf([...ring(0), ...ring(t.h)])} fill="#a4acb5" />
        <polygon points={poly(ring(t.h))} fill="#c9ced4" />
      </g>
    )
  })
}

/** A label in a pill, pinned to a point in the picture. */
export function pinLabel(project: Project, key: string, at: Vec, text: string, look: { fg: string; bg: string; border: string }) {
  const [x, y] = project(at)
  const w = text.length * 5.4 + 14
  return (
    <g key={key} pointerEvents="none">
      <rect x={x - w / 2} y={y - 15} width={w} height={14} rx={7} fill={look.bg} stroke={look.border} strokeWidth={0.8} />
      <text x={x} y={y - 5} textAnchor="middle" fontSize={9} fontWeight={600} fill={look.fg}>{text}</text>
    </g>
  )
}

export const LABEL_PLAIN = { fg: '#3b4652', bg: '#ffffff', border: '#dde3ea' }
export const LABEL_GREEN = { fg: '#2f6f4d', bg: '#e8f4ed', border: '#b5dcc6' }
export const LABEL_ROSE = { fg: '#a8325a', bg: '#fbe8ee', border: '#e7a9bd' }

/** "Drag to orbit", labels on/off and zoom buttons. */
export function OrbitControls({ labels, onLabels, zoomIn, zoomOut }: { labels: boolean; onLabels: () => void; zoomIn: () => void; zoomOut: () => void }) {
  return (
    <div className="flex items-center justify-end gap-1.5 mb-2">
      <span className="text-[10px] text-text-subtle mr-1">Drag to orbit</span>
      <button type="button" onClick={onLabels}
        className="px-2.5 py-1 rounded-full border border-border text-[10.5px] text-text-muted cursor-pointer">Labels {labels ? 'on' : 'off'}</button>
      <button type="button" aria-label="Zoom in" onClick={zoomIn}
        className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-text-muted cursor-pointer"><Plus className="w-3 h-3" /></button>
      <button type="button" aria-label="Zoom out" onClick={zoomOut}
        className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-text-muted cursor-pointer"><Minus className="w-3 h-3" /></button>
    </div>
  )
}
