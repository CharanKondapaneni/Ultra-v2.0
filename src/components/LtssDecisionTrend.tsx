import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid } from 'recharts'
import IllustrativeDataChip from '@/components/IllustrativeDataChip'

export interface TrendWeek {
  week: string
  avgDays: number
}

export interface LtssDecisionTrendData {
  weeks: TrendWeek[]
  targetDays?: number
  heading?: string
  subtitle?: string
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border-subtle rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-text mb-0.5">{label}</p>
      <p className="text-brand font-bold">{payload[0].value} days avg</p>
    </div>
  )
}

export default function LtssDecisionTrend({ data }: { data: LtssDecisionTrendData }) {
  const values = data.weeks.map(w => w.avgDays)
  const min = Math.max(0, Math.min(...values) - 8)
  const max = Math.max(...values) + 8

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="text-sm font-semibold text-text">{data.heading ?? 'Time-to-Decision Trend'}</h3>
        <IllustrativeDataChip />
      </div>
      {data.subtitle && <p className="text-[12px] text-text-muted mb-4">{data.subtitle}</p>}

      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.weeks} margin={{ top: 8, right: 12, bottom: 0, left: -10 }}>
            <CartesianGrid stroke="var(--color-border-subtle)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="week"
              tick={{ fontSize: 10, fill: 'var(--color-text-subtle)' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[min, max]}
              tick={{ fontSize: 10, fill: 'var(--color-text-subtle)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => `${v}d`}
            />
            <Tooltip content={<CustomTooltip />} />
            {data.targetDays != null && (
              <ReferenceLine
                y={data.targetDays}
                stroke="var(--color-success-600)"
                strokeDasharray="5 3"
                strokeWidth={1.5}
                label={{ value: `Target: ${data.targetDays}d`, fontSize: 10, fill: 'var(--color-success-700)', position: 'insideTopRight', dy: -4 }}
              />
            )}
            <Line
              type="monotone"
              dataKey="avgDays"
              stroke="var(--color-brand)"
              strokeWidth={2.5}
              dot={{ r: 3, fill: 'var(--color-brand)', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: 'var(--color-brand)', strokeWidth: 2, stroke: 'white' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
