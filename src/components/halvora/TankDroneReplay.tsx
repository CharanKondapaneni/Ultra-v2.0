import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Box, Eye, Minus, Pause, Play, Plus, RotateCcw, ScanLine, ArrowUpFromLine } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'

/**
 * A replay of a tethered drone testing the air inside a closed tank, drawn as a simple 3D picture
 * (projected in SVG, no 3D library). The tank is a cylinder; each test place is a dot that turns
 * green (safe) or red (too much gas) when the drone reaches it, or amber if it could not be tested.
 * Views: outside, from the floor, from above, and a laser-scan style picture. Drag to orbit.
 */

type Vec = [number, number, number]

export interface TankPlace { x: number; y: number; z: number; result: 'safe' | 'gas' | 'untested' }
export interface TankLabelled { label: string; x: number; y: number; z: number }

export interface TankDroneReplayProps {
  title: string
  /** Tank radius and height, in metres. */
  radius: number
  height: number
  /** Test places in the order the drone visits them. */
  places: TankPlace[]
  posts: { x: number; y: number }[]
  markers: TankLabelled[]
  machine: { x: number; y: number; w: number; d: number; h: number }
  /** The door, on the wall, and where the pilot stands outside. */
  door: TankLabelled
  crew: TankLabelled
  /** Where the gas lay on the floor (shown once the drone finds it). */
  gasPatch: { x: number; y: number; r: number }
  startTime: string
  minutes: number
  note?: string
  summary: string
}

type View = 'outside' | 'floor' | 'above' | 'scan'
const VIEWS: { id: View; label: string; Icon: typeof Box; pitch: number }[] = [
  { id: 'outside', label: 'Outside', Icon: Box, pitch: 24 },
  { id: 'floor', label: 'From the floor', Icon: ArrowUpFromLine, pitch: 6 },
  { id: 'above', label: 'From above', Icon: Eye, pitch: 88 },
  { id: 'scan', label: 'Laser scan picture', Icon: ScanLine, pitch: 24 },
]

const W = 800
const H = 300
const PLAY_SECONDS = 16

const clock = (start: string, add: number) => {
  const [h, m] = start.split(':').map(Number)
  const total = h * 60 + m + Math.floor(add)
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

const RESULT_COLOR = { safe: '#3f9e6f', gas: TONES.critical.fg, untested: '#c99a2e', pending: '#cbd3dc' }

function hull(pts: [number, number][]) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q) }
  const upper: [number, number][] = []
  for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q) }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

export default function TankDroneReplay(props: TankDroneReplayProps) {
  const { title, radius: R, height: TH, places, posts, markers, machine, door, crew, gasPatch, startTime, minutes, note, summary } = props

  const [view, setView] = useState<View>('outside')
  const [yaw, setYaw] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [labels, setLabels] = useState(true)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const drag = useRef<{ x: number; yaw: number } | null>(null)
  const frame = useRef<number | null>(null)

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setT(prev => {
        const next = prev + (dt * minutes) / PLAY_SECONDS
        if (next >= minutes) { setPlaying(false); return minutes }
        return next
      })
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return () => { if (frame.current) cancelAnimationFrame(frame.current) }
  }, [playing, minutes])

  // ── Projection ────────────────────────────────────────────────────────────
  const pitch = (VIEWS.find(v => v.id === view)!.pitch * Math.PI) / 180
  const scale = 13 * zoom * (view === 'above' ? 0.95 : 1)
  const cy = view === 'above' ? H / 2 : view === 'floor' ? H * 0.68 : H * 0.62
  const project = useMemo(() => {
    const ca = Math.cos(yaw), sa = Math.sin(yaw), ce = Math.cos(pitch), se = Math.sin(pitch)
    return ([x, y, z]: Vec): [number, number] => {
      const xr = x * ca - y * sa
      const yr = x * sa + y * ca
      return [W / 2 + scale * xr, cy - scale * (z * ce + yr * se)]
    }
  }, [yaw, pitch, scale, cy])
  const path = (pts: Vec[], close = false) =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${project(p).map(v => v.toFixed(1)).join(',')}`).join('') + (close ? 'Z' : '')
  const ring = (r: number, z: number, cx = 0, cyw = 0, n = 64): Vec[] =>
    Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cyw + r * Math.sin((i / n) * Math.PI * 2), z])

  // ── Replay state ──────────────────────────────────────────────────────────
  const stepMinutes = (minutes - 2) / places.length
  const reached = Math.max(0, Math.min(places.length, Math.floor((t - 1) / stepMinutes) + 1))
  const counts = { safe: 0, gas: 0, untested: 0, pending: places.length - reached }
  places.slice(0, reached).forEach(p => { counts[p.result] += 1 })
  const drone: Vec = reached > 0 && reached <= places.length
    ? [places[reached - 1].x, places[reached - 1].y, places[reached - 1].z + 0.4]
    : [door.x * 0.85, door.y * 0.85, 1.2]
  const gasFound = counts.gas > 0
  const done = t >= minutes

  const toggle = () => {
    if (done) { setT(0); setPlaying(true); return }
    setPlaying(p => !p)
  }

  // ── Drag to orbit ─────────────────────────────────────────────────────────
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    drag.current = { x: e.clientX, yaw }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag.current) return
    setYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.01)
  }
  const onUp = () => { drag.current = null }

  const scan = view === 'scan'
  const wallStroke = scan ? '#5b8fd9' : '#a9bdd6'
  const wallDash = scan ? '0.6 3' : undefined
  const levels = [0, TH * 0.2, TH * 0.4, TH * 0.6, TH * 0.8, TH]

  const machineCorners: Vec[] = []
  for (const dx of [0, machine.w]) for (const dy of [0, machine.d]) for (const dz of [0, machine.h])
    machineCorners.push([machine.x + dx, machine.y + dy, dz])

  const label = (key: string, at: Vec, text: string, tone = 'var(--color-text)') => {
    const [x, y] = project(at)
    const w = text.length * 5.6 + 14
    return (
      <g key={key} pointerEvents="none">
        <rect x={x - w / 2} y={y - 16} width={w} height={14} rx={7} fill="white" opacity={0.92} />
        <text x={x} y={y - 6} textAnchor="middle" fontSize={9.5} fontWeight={600} fill={tone}>{text}</text>
      </g>
    )
  }

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-2.5">{title}</h3>

      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
        {VIEWS.map(v => (
          <button
            key={v.id}
            type="button"
            onClick={() => { setView(v.id); if (v.id === 'outside') setYaw(0) }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10.5px] font-medium cursor-pointer transition-colors"
            style={view === v.id
              ? { background: TONES.success.bg, borderColor: TONES.success.fg, color: TONES.success.fg }
              : { borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
          >
            <v.Icon className="w-3 h-3" /> {v.label}
          </button>
        ))}
        <span className="ml-auto text-[10px] text-text-subtle">Drag to orbit</span>
        <button type="button" onClick={() => setLabels(l => !l)}
          className="px-2.5 py-1 rounded-full border border-border text-[10.5px] text-text-muted cursor-pointer">
          Labels {labels ? 'on' : 'off'}
        </button>
        <button type="button" aria-label="Zoom in" onClick={() => setZoom(z => Math.min(1.8, z + 0.15))}
          className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-text-muted cursor-pointer"><Plus className="w-3 h-3" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom(z => Math.max(0.6, z - 0.15))}
          className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-text-muted cursor-pointer"><Minus className="w-3 h-3" /></button>
      </div>

      <div className="rounded-xl overflow-hidden" style={{ background: '#eef2f6' }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block select-none touch-none"
          style={{ cursor: drag.current ? 'grabbing' : 'grab' }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}
          role="img" aria-label={title}
        >
          {/* Ground and floor */}
          {!scan && <path d={path(ring(R * 1.55, 0), true)} fill="#e2e8ef" />}
          <path d={path(ring(R, 0), true)} fill={scan ? 'none' : '#a3adb8'} fillOpacity={0.75} stroke={wallStroke} strokeWidth={1} strokeDasharray={wallDash} />
          {gasFound && (
            <path d={path(ring(gasPatch.r, 0.02, gasPatch.x, gasPatch.y, 40), true)}
              fill={TONES.warning.fg} fillOpacity={0.28} />
          )}

          {/* Machine on the floor */}
          <polygon
            points={hull(machineCorners.map(project)).map(p => p.join(',')).join(' ')}
            fill={scan ? 'none' : '#6f7a86'} stroke={scan ? wallStroke : '#4f5a66'} strokeWidth={1} strokeDasharray={wallDash}
          />

          {/* Posts */}
          {posts.map((p, i) => (
            <path key={i} d={path([[p.x, p.y, 0], [p.x, p.y, TH + 0.6]])} stroke={scan ? wallStroke : '#8b96a3'} strokeWidth={3} strokeDasharray={wallDash} />
          ))}

          {/* Tank wall */}
          {levels.map(z => (
            <path key={z} d={path(ring(R, z), true)} fill="none" stroke={wallStroke} strokeWidth={z === TH ? 1.6 : 0.9} strokeDasharray={wallDash} />
          ))}
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2
            return <path key={i} d={path([[R * Math.cos(a), R * Math.sin(a), 0], [R * Math.cos(a), R * Math.sin(a), TH]])}
              stroke={wallStroke} strokeWidth={0.7} strokeDasharray={wallDash} />
          })}

          {/* Position markers on lines from the roof */}
          {markers.map(m => (
            <g key={`${m.x}-${m.y}`}>
              <path d={path([[m.x, m.y, m.z], [m.x, m.y, 0.4]])} stroke="#8a7be0" strokeWidth={1} />
              {(() => { const [x, y] = project([m.x, m.y, m.z]); return <rect x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill="#263445" /> })()}
            </g>
          ))}

          {/* Test places */}
          {places.map((p, i) => {
            const state = i < reached ? p.result : 'pending'
            const [x, y] = project([p.x, p.y, p.z])
            return <circle key={i} cx={x} cy={y} r={state === 'pending' ? 1.6 : 2.6} fill={RESULT_COLOR[state]} opacity={state === 'pending' ? 0.8 : 1} />
          })}

          {/* Drone on its safety line, from the door */}
          <path d={path([[door.x, door.y, door.z], [drone[0], drone[1], drone[2] + 0.6], drone])} stroke="#263445" strokeWidth={1} fill="none" />
          {(() => { const [x, y] = project(drone); return <rect x={x - 5} y={y - 4} width={10} height={8} rx={2} fill="#263445" /> })()}

          {/* Door */}
          {(() => { const [x, y] = project([door.x, door.y, door.z]); return <circle cx={x} cy={y} r={5} fill="none" stroke="#263445" strokeWidth={2} /> })()}

          {/* Pilot and gas tester outside */}
          {[-0.6, 0.6].map((dx, i) => {
            const [x, y] = project([crew.x + dx, crew.y, 0])
            return <rect key={i} x={x - 3.5} y={y - 12} width={7} height={12} rx={3} fill={i ? '#263445' : '#4e7fb8'} />
          })}

          {labels && (
            <>
              {markers.map(m => label(`m-${m.x}-${m.y}`, [m.x, m.y, m.z + 0.2], m.label, '#5b4bbd'))}
              {label('drone', [drone[0], drone[1], drone[2] - 0.6], 'Drone, on its safety line')}
              {label('door', [door.x, door.y, door.z + 0.2], door.label)}
              {label('crew', [crew.x, crew.y, -0.6], crew.label)}
            </>
          )}
        </svg>
      </div>

      {note && <p className="text-[10px] text-text-subtle mt-1.5">{note}</p>}

      <div className="flex items-center gap-3 mt-2 rounded-xl border border-border-subtle px-2.5 py-2">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause' : done ? 'Replay' : 'Play'}
          className="w-8 h-8 rounded-full flex items-center justify-center text-white cursor-pointer flex-shrink-0"
          style={{ background: '#1f4f5c' }}
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : done ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <span className="text-[12px] font-bold text-text tabular-nums w-10">{clock(startTime, t)}</span>
        <input
          type="range" min={0} max={minutes} step={0.1} value={t}
          onChange={e => { setPlaying(false); setT(Number(e.target.value)) }}
          aria-label="Replay time"
          className="flex-1 accent-[#3f9e8f]"
        />
        <span className="px-2 py-0.5 rounded-md text-[9.5px] font-semibold" style={{ background: TONES.warning.bg, color: TONES.warning.fg }}>Replay</span>
        <span className="text-[10px] text-text-subtle whitespace-nowrap">{startTime} to {clock(startTime, minutes)}</span>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[10.5px] text-text-muted">
        {([
          ['safe', 'Tested, safe'],
          ['gas', 'Tested, too much gas'],
          ['untested', 'Not tested'],
          ['pending', 'Not yet reached'],
        ] as const).map(([k, label]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: RESULT_COLOR[k] }} />
            <span className="font-bold text-text tabular-nums">{counts[k]}</span> {label}
          </span>
        ))}
      </div>
      <p className="text-[12px] text-text-muted mt-2">{summary}</p>
    </div>
  )
}
