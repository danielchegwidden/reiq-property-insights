import { useQuery } from '@tanstack/react-query'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import { format, parse } from 'date-fns'
import { CreditCard } from 'lucide-react'
import { api } from '../api/client'
import { useFilters } from '../store/filters'
import FilterBar from '../components/FilterBar'
import FinanceShareDonut from '../components/FinanceShareDonut'
import MetricCard from '../components/MetricCard'

function formatYM(value: string): string {
  try {
    return format(parse(value, 'yyyy-MM', new Date()), 'MMM yy')
  } catch {
    return value
  }
}

function SkeletonBlock({ height = 300 }: { height?: number }) {
  return <div className="bg-white rounded-xl shadow-sm animate-pulse" style={{ height }} />
}

export default function FinanceAnalytics() {
  const filters = useFilters()
  const filterParams = {
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    property_type: filters.propertyType || undefined,
    lga: filters.lga || undefined,
  }

  const { data: financeData, isLoading } = useQuery({
    queryKey: ['finance', 'share', filterParams],
    queryFn: () => api.finance.share(filterParams),
  })

  const monthly = financeData?.monthly ?? []
  const avgFinance =
    monthly.length > 0
      ? monthly.reduce((s, d) => s + d.finance_share_pct, 0) / monthly.length
      : null

  const financed = financeData?.financed_pct ?? 0
  const cash = financeData?.cash_pct ?? 0

  // Trend: compare last month vs first month
  const trend =
    monthly.length >= 2
      ? monthly[monthly.length - 1].finance_share_pct - monthly[0].finance_share_pct
      : undefined

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Finance Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">
          Financed vs cash purchase trends across Queensland
        </p>
      </div>

      <div className="mb-6">
        <FilterBar />
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {isLoading ? (
          <>
            <SkeletonBlock height={110} />
            <SkeletonBlock height={110} />
            <SkeletonBlock height={110} />
          </>
        ) : (
          <>
            <MetricCard
              title="Financed Purchases"
              value={`${financed.toFixed(1)}%`}
              trend={trend}
              trendLabel="period change"
              icon={<CreditCard size={18} />}
              color="navy"
            />
            <MetricCard
              title="Cash Purchases"
              value={`${cash.toFixed(1)}%`}
              color="red"
            />
            <MetricCard
              title="Avg Finance Share"
              value={avgFinance != null ? `${avgFinance.toFixed(1)}%` : '—'}
              subtitle="monthly average for period"
            />
          </>
        )}
      </div>

      {/* Donut + line chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          {isLoading ? (
            <SkeletonBlock height={260} />
          ) : (
            <FinanceShareDonut financed_pct={financed} cash_pct={cash} />
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-base font-bold text-gray-900 mb-1">Finance Share Over Time</h3>
          <p className="text-xs text-gray-500 mb-4">Monthly % of financed purchases</p>
          {isLoading ? (
            <div className="h-56 bg-gray-100 rounded animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart
                data={monthly.map((d) => ({ ...d, ym: formatYM(d.year_month) }))}
                margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="ym"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e5e7eb' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Finance Share']} />
                {avgFinance != null && (
                  <ReferenceLine
                    y={avgFinance}
                    stroke="#9ca3af"
                    strokeDasharray="4 2"
                    label={{ value: 'Avg', position: 'right', fontSize: 11, fill: '#9ca3af' }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="finance_share_pct"
                  name="Finance Share"
                  stroke="#1A2344"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: '#1A2344' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
