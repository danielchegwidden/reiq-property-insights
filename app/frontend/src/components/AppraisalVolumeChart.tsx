import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts'
import { format, parse } from 'date-fns'
import type { AppraisalTrend } from '../types'

interface AppraisalVolumeChartProps {
  data: AppraisalTrend[]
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
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      <p className="text-gray-600">
        Appraisals: <span className="font-bold text-gray-900">{payload[0].value}</span>
      </p>
      {payload[1] && (
        <p className="text-gray-600">
          MoM Change:{' '}
          <span
            className={`font-bold ${
              payload[1].value >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {payload[1].value >= 0 ? '+' : ''}
            {payload[1].value.toFixed(1)}%
          </span>
        </p>
      )}
    </div>
  )
}

interface LabelProps {
  x?: number
  y?: number
  value?: number
}

function WowBadge({ x = 0, y = 0, value = 0 }: LabelProps) {
  if (Math.abs(value) <= 20) return null
  const positive = value >= 0
  return (
    <g>
      <rect
        x={x - 18}
        y={y - 22}
        width={36}
        height={16}
        rx={8}
        fill={positive ? '#dcfce7' : '#fee2e2'}
      />
      <text
        x={x}
        y={y - 10}
        textAnchor="middle"
        fontSize={9}
        fontWeight={600}
        fill={positive ? '#16a34a' : '#dc2626'}
      >
        {positive ? '+' : ''}
        {value.toFixed(0)}%
      </text>
    </g>
  )
}

export default function AppraisalVolumeChart({
  data,
  title = 'Appraisal Volume Trend',
}: AppraisalVolumeChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    year_month_fmt: formatYearMonth(d.year_month),
  }))

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h3 className="text-base font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-xs text-gray-500 mb-4">Monthly appraisal request volumes — badges show MoM changes &gt;20%</p>

      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={chartData} margin={{ top: 30, right: 10, left: 10, bottom: 5 }}>
          <defs>
            <linearGradient id="appraisalGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#C8102E" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#C8102E" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis
            dataKey="year_month_fmt"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="appraisal_count"
            name="Appraisals"
            stroke="#C8102E"
            strokeWidth={2.5}
            fill="url(#appraisalGradient)"
            activeDot={{ r: 5, fill: '#C8102E' }}
          >
            <LabelList dataKey="wow_change_pct" content={WowBadge as never} />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
