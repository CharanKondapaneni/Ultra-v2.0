import { Building2, RadioTower, Tag } from 'lucide-react'
import { TONES, CARD_CLASS, CARD_STYLE, type Tone } from './tone'

export interface StatTile { value: string; label: string; tone: Tone }
export interface JoinedSource { label: string; kind: 'network' | 'tags' | 'systems' }

const SOURCE_LOOK: Record<JoinedSource['kind'], { Icon: typeof Tag; tone: Tone }> = {
  network: { Icon: RadioTower, tone: 'info' },
  tags: { Icon: Tag, tone: 'warning' },
  systems: { Icon: Building2, tone: 'lavender' },
}

export interface StatTilesCardProps {
  title: string
  tiles: StatTile[]
  joinedFrom?: JoinedSource[]
}

/** A headline with coloured number tiles and the data it was joined from. */
export default function StatTilesCard({ title, tiles, joinedFrom = [] }: StatTilesCardProps) {
  return (
    <div className={CARD_CLASS} style={CARD_STYLE}>
      <h3 className="text-[15px] font-bold text-text mb-3">{title}</h3>
      <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${Math.max(tiles.length, 1)}, minmax(0, 1fr))` }}>
        {tiles.map(t => (
          <div key={t.label} className="rounded-xl px-3.5 py-3" style={{ background: TONES[t.tone].bg }}>
            <div className="text-2xl font-bold leading-tight" style={{ color: TONES[t.tone].fg }}>{t.value}</div>
            <div className="text-[11px] mt-1" style={{ color: TONES[t.tone].fg }}>{t.label}</div>
          </div>
        ))}
      </div>
      {joinedFrom.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          <span className="text-[10.5px] text-text-subtle mr-0.5">Joined from:</span>
          {joinedFrom.map(src => {
            const { Icon, tone } = SOURCE_LOOK[src.kind]
            return (
              <span
                key={src.label}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium"
                style={{ background: TONES[tone].bg, color: TONES[tone].fg }}
              >
                <Icon className="w-3 h-3" />
                {src.label}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
