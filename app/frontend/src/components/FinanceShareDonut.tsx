import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

interface FinanceShareDonutProps {
  financed_pct: number
  cash_pct: number
  title?: string
}

interface CustomLabelProps {
  cx: number
  cy: number
  midAngle: number
  innerRadius: number
  outerRadius: number
  value: number
}

const RADIAN = Math.PI / 180

function renderCustomLabel({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  value,
}: CustomLabelProps) {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)

  if (value < 5) return null

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={13}
      fontWeight={600}
    >
      {`${value.toFixed(1)}%`}
    </text>
  )
}

interface TooltipPayload {
  name: string
  value: number
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700">{payload[0].name}</p>
      <p className="text-gray-600 mt-0.5">
        <span className="font-bold text-gray-900">{payload[0].value.toFixed(1)}%</span> of transactions
      </p>
    </div>
  )
}

export default function FinanceShareDonut({
  financed_pct,
  cash_pct,
  title = 'Finance vs Cash',
}: FinanceShareDonutProps) {
  const pieData = [
    { name: 'Financed', value: financed_pct },
    { name: 'Cash', value: cash_pct },
  ]

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h3 className="text-base font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-xs text-gray-500 mb-2">Purchase method breakdown</p>

      <div className="relative">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              dataKey="value"
              labelLine={false}
              label={renderCustomLabel as never}
            >
              <Cell fill="#1A2344" />
              <Cell fill="#e5e7eb" />
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Centre text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold text-reiq-navy leading-none">
            {financed_pct.toFixed(0)}%
          </span>
          <span className="text-xs text-gray-500 mt-0.5">Financed</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-1">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-reiq-navy inline-block" />
          <span className="text-xs text-gray-600">Financed</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-gray-200 inline-block" />
          <span className="text-xs text-gray-600">Cash</span>
        </div>
      </div>
    </div>
  )
}
