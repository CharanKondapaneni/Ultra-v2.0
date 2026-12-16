import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE } from './tone'

/**
 * A replay of who was in an area while its radio mast was weak. Positions are in plan units
 * (the plan is width × height, from its top-left corner). Press Play to run the clock from start
 * to end: each person's dot turns from grey to amber to rose the longer their badge goes without a
 * fast signal, the numbers update, and the step for the current minute is highlighted.
 */

export interface ReplayMast { id: string; label: string; x: number; y: number; reach: number; weak?: boolean }
export interface ReplayJob { id: string; label: string; x: number; y: number; crew: number; labelBelow?: boolean }
export interface ReplayStep { minute: number; text: string; expected?: boolean }

export interface SignalReplayMapProps {
  title: string
  width: number
  height: number
  /** Clock at minute 0, "HH:MM". */
  startTime: string
  /** Minutes the replay runs; the signal returns at the end. */
  minutes: number
  masts: ReplayMast[]
  /** The area that loses the fast signal. */
  area: { x: number; y: number; width: number; height: number; label: string }
  jobs: ReplayJob[]
  people: number
  steps: ReplayStep[]
  legend: [string, string]
  summary: string
  /** Minutes without a fast signal at which a dot turns amber, then rose. */
  amberAfter?: number
  roseAfter?: number
}

const clock = (start: string, add: number) => {
  const [h, m] = start.split(':').map(Number)
  const total = h * 60 + m + Math.floor(add)
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** Fixed pseudo-random positions, so the picture is the same on every render. */
function scatter(count: number, area: SignalReplayMapProps['area'], avoid: { x: number; y: number }[]) {
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const pts: { x: number; y: number; lag: number }[] = []
  let guard = 0
  while (pts.length < count && guard++ < 5000) {
    const x = area.x + 1.2 + rand() * (area.width - 2.4)
    const y = area.y + 1.2 + rand() * (area.height - 2.4)
    if (avoid.some(a => Math.hypot(a.x - x, a.y - y) < 3)) continue
    if (pts.some(p => Math.hypot(p.x - x, p.y - y) < 1.6)) continue
    pts.push({ x, y, lag: rand() * 1.5 })
  }
  return pts
}

const PLAY_SECONDS = 12

export default function SignalReplayMap(props: SignalReplayMapProps) {
  const { title, width, height, startTime, minutes, masts, area, jobs, people, steps, legend, summary } = props
  const amberAfter = props.amberAfter ?? 3
  const roseAfter = props.roseAfter ?? 6

  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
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

  const dots = useMemo(() => scatter(people, area, jobs), [people, area, jobs])
  const restored = t >= minutes
  const quiet = (lag: number) => (restored ? 0 : Math.max(0, t - lag))
  const dotColor = (lag: number) => {
    const q = quiet(lag)
    if (q >= roseAfter) return TONES.critical.fg
    if (q >= amberAfter) return TONES.warning.fg
    return '#9aa3b2'
  }
  const without = restored ? 0 : people
  const sinceLast = restored ? 0 : Math.floor(t)
  const current = [...steps].reverse().find(s => s.minute <= t) ?? steps[0]
  const done = t >= minutes

  const toggle = () => {
    if (done) { setT(0); setPlaying(true); return }
    setPlaying(p => !p)
  }

  const tiles = [
    { value: String(people), label: 'people in the area', tone: null },
    { value: String(without), label: 'without the fast signal', tone: without > 0 ? 'critical' as const : null },
    { value: `${sinceLast} min`, label: 'since the last fast signal', tone: null },
  ]

  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[14px] font-bold text-text mb-2.5">{title}</h3>
      <div className="flex items-center gap-2 mb-3">
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border text-[11px] font-medium text-text hover:border-brand/40 hover:text-brand transition-colors cursor-pointer"
        >
          {playing ? <Pause className="w-3 h-3" /> : done ? <RotateCcw className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {playing ? 'Pause' : done ? 'Replay' : 'Play'}
        </button>
        <span className="px-2.5 py-1 rounded-full bg-surface-2 border border-border-subtle text-[11px] font-semibold text-text tabular-nums">
          {clock(startTime, t)}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* The plan fills the panel (as tall as the steps beside it); the drawing stays centred */}
        <div className="rounded-xl bg-surface-2 border border-border-subtle overflow-hidden flex items-center min-h-[260px]">
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full block" role="img" aria-label={title}>
            {masts.map(m => (
              <circle
                key={`reach-${m.id}`} cx={m.x} cy={m.y} r={m.reach}
                fill={`color-mix(in srgb, ${TONES.info.fg} ${m.weak && !restored ? 6 : 10}%, transparent)`}
                stroke={TONES.info.border} strokeWidth={0.25}
              />
            ))}

            <rect
              x={area.x} y={area.y} width={area.width} height={area.height} rx={0.6}
              fill="rgba(120,120,140,0.08)" stroke={TONES.critical.border} strokeWidth={0.3} strokeDasharray="1 0.7"
            />

            {dots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r={0.55} fill="var(--color-surface)" stroke={dotColor(d.lag)} strokeWidth={0.25} />
            ))}

            {jobs.map(j => (
              <g key={j.id}>
                {Array.from({ length: j.crew }, (_, k) => {
                  const a = (k / j.crew) * Math.PI * 2 - Math.PI / 4
                  return (
                    <circle key={k} cx={j.x + Math.cos(a) * 1.9} cy={j.y + Math.sin(a) * 1.9} r={0.65}
                      fill={TONES.lavender.bg} stroke={TONES.lavender.fg} strokeWidth={0.3} />
                  )
                })}
                <rect x={j.x - 1.2} y={j.y - 1.2} width={2.4} height={2.4} rx={0.4}
                  fill={TONES.lavender.border} stroke={TONES.lavender.fg} strokeWidth={0.3} />
                <text
                  x={j.x} y={j.labelBelow ? j.y + 4.3 : j.y - 3.2} textAnchor="middle"
                  fontSize={1.9} fontWeight={700} fill="#3b3567"
                  stroke="var(--color-surface-2)" strokeWidth={0.5} paintOrder="stroke"
                >
                  {j.label}
                </text>
              </g>
            ))}

            <text x={area.x + area.width / 2} y={area.y + area.height + 2.6} textAnchor="middle"
              fontSize={2} fontWeight={700} fill={restored ? TONES.success.fg : TONES.critical.fg}>
              {restored ? 'Fast safety signal is back' : area.label}
            </text>

            {masts.map(m => {
              const c = m.weak && !restored ? TONES.critical.fg : TONES.info.fg
              return (
                <g key={`mast-${m.id}`}>
                  <polygon points={`${m.x},${m.y - 1.6} ${m.x - 1.5},${m.y + 1.1} ${m.x + 1.5},${m.y + 1.1}`}
                    fill={`color-mix(in srgb, ${c} 35%, white)`} stroke={c} strokeWidth={0.3} />
                  <text x={m.x} y={m.y + 3.6} textAnchor="middle" fontSize={1.7} fontWeight={600} fill={c}>{m.label}</text>
                </g>
              )
            })}
          </svg>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-3 gap-2">
            {tiles.map(tile => {
              const tone = tile.tone ? TONES[tile.tone] : null
              return (
                <div
                  key={tile.label}
                  className="rounded-xl border px-2.5 py-2"
                  style={tone ? { background: tone.bg, borderColor: tone.border } : { borderColor: 'var(--color-border)' }}
                >
                  <div className="text-[16px] font-bold leading-tight tabular-nums whitespace-nowrap" style={{ color: tone?.fg ?? 'var(--color-text)' }}>{tile.value}</div>
                  <div className="text-[9.5px] leading-snug mt-0.5" style={{ color: tone?.fg ?? 'var(--color-text-muted)' }}>{tile.label}</div>
                </div>
              )
            })}
          </div>
          {steps.map(s => {
            const active = s === current
            const future = s.minute > t
            const timeTone = s.minute >= minutes ? TONES.success.fg : s.minute === 0 ? TONES.critical.fg : TONES.warning.fg
            return (
              <div
                key={s.minute + s.text}
                className="rounded-xl border px-3 py-1.5 text-[11px] leading-snug transition-colors"
                style={active
                  ? { background: TONES.critical.bg, borderColor: TONES.critical.border, color: 'var(--color-text)' }
                  : { borderColor: 'var(--color-border-subtle)', color: future ? 'var(--color-text-subtle)' : 'var(--color-text-muted)' }}
              >
                <span className="font-semibold mr-1.5 tabular-nums" style={{ color: active ? TONES.critical.fg : timeTone, opacity: future && !active ? 0.75 : 1 }}>
                  {clock(startTime, s.minute)}
                </span>
                {s.text}
                {s.expected && <span className="text-[9.5px] text-text-subtle ml-1">(expected)</span>}
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mt-3 text-[10.5px] text-text-muted leading-relaxed">
        <p>{legend[0]}</p>
        <p>{legend[1]}</p>
      </div>
      <p className="text-[12px] text-text-muted mt-2">{summary}</p>
    </div>
  )
}
