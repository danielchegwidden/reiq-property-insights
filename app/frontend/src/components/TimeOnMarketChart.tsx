import { useMemo } from 'react'
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { format, parse } from 'date-fns'
import type { MonthlyTOM } from '../types'

interface TimeOnMarketChartProps {
  data: MonthlyTOM[]
  title?: string
}

function formatYearMonth(value: string): string {
  try {
    return format(parse(value, 'yyyy-MM', new Date()), 'MMM yy')
  } catch {
    return value
  }
}

interface TooltipPayload {
  name: string
  value: number
  color: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <span
            className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-semibold text-gray-900">
            {typeof entry.value === 'number' ? `${entry.value.toFixed(1)} days` : entry.value}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function TimeOnMarketChart({
  data,
  title = 'Time on Market',
}: TimeOnMarketChartProps) {
  const chartData = useMemo(() => {
    const WINDOW = 12
    return data.map((d, i) => {
      // 12-month rolling average
      const slice = data.slice(Math.max(0, i - WINDOW + 1), i + 1)
      const rollingAvg = slice.reduce((sum, x) => sum + x.median_dom, 0) / slice.length

      return {
        ...d,
        year_month_fmt: formatYearMonth(d.year_month),
        rolling_avg: Math.round(rollingAvg * 10) / 10,
        // Use an array for the IQR band area
        iqr_band: [d.p25_dom, d.p75_dom] as [number, number],
      }
    })
  }, [data])

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-500 mt-0.5">Median days on market with IQR band and 12-month rolling average</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <defs>
            <linearGradient id="iqrGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1A2344" stopOpacity={0.12} />
              <stop offset="95%" stopColor="#1A2344" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="year_month_fmt"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            tickFormatter={(v) => `${v}d`}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />

          {/* IQR band — use two overlapping Areas */}
          <Area
            type="monotone"
            dataKey="p75_dom"
            name="P75 DOM"
            stroke="none"
            fill="url(#iqrGradient)"
            legendType="none"
          />
          <Area
            type="monotone"
            dataKey="p25_dom"
            name="P25 DOM"
            stroke="none"
            fill="white"
            legendType="none"
          />

          {/* Median line */}
          <Line
            type="monotone"
            dataKey="median_dom"
            name="Median DOM"
            stroke="#1A2344"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: '#1A2344' }}
          />

          {/* Rolling average */}
          <Line
            type="monotone"
            dataKey="rolling_avg"
            name="12-Month Avg"
            stroke="#C8102E"
            strokeWidth={1.5}
            strokeDasharray="5 3"
            dot={false}
            activeDot={{ r: 4, fill: '#C8102E' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
