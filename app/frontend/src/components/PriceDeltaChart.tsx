import { Info } from 'lucide-react'
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Dot,
} from 'recharts'
import { format, parse } from 'date-fns'
import type { MonthlyPriceDelta } from '../types'

interface PriceDeltaChartProps {
  data: MonthlyPriceDelta[]
  title?: string
}

function formatYearMonth(value: string): string {
  try {
    return format(parse(value, 'yyyy-MM', new Date()), 'MMM yy')
  } catch {
    return value
  }
}

function formatPrice(value: number): string {
  return `$${(value / 1000).toFixed(0)}K`
}

function formatPct(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`
}

interface CustomDotProps {
  cx?: number
  cy?: number
  value?: number
  payload?: MonthlyPriceDelta
}

function DeltaDot(props: CustomDotProps) {
  const { cx, cy, value } = props
  if (cx === undefined || cy === undefined || value === undefined) return null
  const color = value >= 0 ? '#16a34a' : '#dc2626'
  return <Dot cx={cx} cy={cy} r={4} fill={color} stroke={color} strokeWidth={1} />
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
      <p className="font-semibold text-gray-700 mb-2">{label ? formatYearMonth(label) : ''}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <span
            className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-semibold text-gray-900">
            {entry.name === 'Price Delta %'
              ? formatPct(entry.value)
              : formatPrice(entry.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function PriceDeltaChart({ data, title = 'Price Delta Analysis' }: PriceDeltaChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    year_month_fmt: formatYearMonth(d.year_month),
  }))

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      {/* REIQ callout banner */}
      <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">
        <Info size={14} className="text-reiq-red flex-shrink-0" />
        <p className="text-xs font-medium text-reiq-red">
          Only REIQ has both listing AND final sale data for Queensland
        </p>
      </div>

      <h3 className="text-base font-bold text-gray-900 mb-4">{title}</h3>

      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 5, right: 50, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="year_month_fmt"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          {/* Left Y axis: prices */}
          <YAxis
            yAxisId="price"
            orientation="left"
            tickFormatter={formatPrice}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
            width={60}
          />
          {/* Right Y axis: delta % */}
          <YAxis
            yAxisId="delta"
            orientation="right"
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
            width={45}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            iconType="square"
          />
          <ReferenceLine yAxisId="delta" y={0} stroke="#9ca3af" strokeDasharray="4 2" />
          <Bar
            yAxisId="price"
            dataKey="median_list_price"
            name="Median List Price"
            fill="#d1d5db"
            fillOpacity={0.6}
            radius={[2, 2, 0, 0]}
            barSize={12}
          />
          <Bar
            yAxisId="price"
            dataKey="median_sale_price"
            name="Median Sale Price"
            fill="#1A2344"
            radius={[2, 2, 0, 0]}
            barSize={12}
          />
          <Line
            yAxisId="delta"
            type="monotone"
            dataKey="median_price_delta_pct"
            name="Price Delta %"
            dot={<DeltaDot />}
            activeDot={{ r: 6 }}
            strokeWidth={2}
            stroke="#6b7280"
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
