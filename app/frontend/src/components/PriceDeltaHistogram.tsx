import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
} from 'recharts'

interface BucketData {
  bucket: string
  count: number
}

interface PriceDeltaHistogramProps {
  data: BucketData[]
  title?: string
}

const BUCKET_COLORS: Record<string, string> = {
  '< -10%': '#dc2626',
  '-10 to -5%': '#ef4444',
  '-5 to 0%': '#fca5a5',
  '0 to +5%': '#86efac',
  '+5 to +10%': '#22c55e',
  '> +10%': '#16a34a',
}

const DEFAULT_BUCKETS: BucketData[] = [
  { bucket: '< -10%', count: 0 },
  { bucket: '-10 to -5%', count: 0 },
  { bucket: '-5 to 0%', count: 0 },
  { bucket: '0 to +5%', count: 0 },
  { bucket: '+5 to +10%', count: 0 },
  { bucket: '> +10%', count: 0 },
]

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
      <p className="font-semibold text-gray-700">{label}</p>
      <p className="text-gray-600 mt-1">
        <span className="font-semibold text-gray-900">{payload[0].value}</span> transactions
      </p>
    </div>
  )
}

export default function PriceDeltaHistogram({
  data,
  title = 'Price Delta Distribution',
}: PriceDeltaHistogramProps) {
  const chartData = data.length > 0 ? data : DEFAULT_BUCKETS

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h3 className="text-base font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-xs text-gray-500 mb-4">Distribution of sale vs list price variance</p>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
          <XAxis
            dataKey="bucket"
            tick={{ fontSize: 10, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickLine={false}
            axisLine={false}
            width={35}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="count" name="Transactions" radius={[3, 3, 0, 0]}>
            {chartData.map((entry) => (
              <Cell
                key={entry.bucket}
                fill={BUCKET_COLORS[entry.bucket] ?? '#9ca3af'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />
          <span className="text-xs text-gray-500">Below list price</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-green-500 inline-block" />
          <span className="text-xs text-gray-500">Above list price</span>
        </div>
      </div>
    </div>
  )
}
