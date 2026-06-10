import { useQuery } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
  PieChart,
  Pie,
} from 'recharts'
import { MapPin } from 'lucide-react'
import { api } from '../api/client'
import { useFilters } from '../store/filters'
import FilterBar from '../components/FilterBar'
import MetricCard from '../components/MetricCard'

const STATE_COLORS: Record<string, string> = {
  QLD: '#1A2344',
  NSW: '#C8102E',
  VIC: '#2563eb',
  Other: '#9ca3af',
  Overseas: '#d97706',
}

function SkeletonBlock({ height = 300 }: { height?: number }) {
  return <div className="bg-white rounded-xl shadow-sm animate-pulse" style={{ height }} />
}

export default function BuyerOrigins() {
  const filters = useFilters()
  const filterParams = {
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    property_type: filters.propertyType || undefined,
    lga: filters.lga || undefined,
  }

  const { data: originsData, isLoading: originsLoading } = useQuery({
    queryKey: ['purchaser', 'origins', filterParams],
    queryFn: () => api.purchaser.origins(filterParams),
  })

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ['purchaser', 'summary', filterParams],
    queryFn: () => api.purchaser.summary(filterParams),
  })

  const origins = originsData?.origins ?? []
  const summary = summaryData

  // Aggregate by state for bar chart
  const stateMap: Record<string, { count: number; medianPrice: number }> = {}
  origins.forEach((o) => {
    const state = o.purchaser_state || 'Other'
    if (!stateMap[state]) stateMap[state] = { count: 0, medianPrice: 0 }
    stateMap[state].count += o.buyer_count
    stateMap[state].medianPrice = o.median_price
  })
  const stateData = Object.entries(stateMap)
    .map(([state, d]) => ({ state, ...d }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  // Pie data from summary
  const pieData = summary
    ? [
        { name: 'QLD', value: summary.qld_pct },
        { name: 'NSW', value: summary.nsw_pct },
        { name: 'VIC', value: summary.vic_pct },
        { name: 'Other States', value: summary.other_state_pct },
        { name: 'Overseas', value: summary.overseas_pct },
      ].filter((d) => d.value > 0)
    : []

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Buyer Origins</h1>
        <p className="text-sm text-gray-500 mt-1">
          Where buyers are coming from across Queensland properties
        </p>
      </div>

      <div className="mb-6">
        <FilterBar />
      </div>

      {/* Summary tiles */}
      {!summaryLoading && summary ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <MetricCard
            title="QLD Buyers"
            value={summary.qld_pct != null ? `${summary.qld_pct.toFixed(1)}%` : '—'}
            icon={<MapPin size={18} />}
            color="navy"
          />
          <MetricCard
            title="NSW Buyers"
            value={summary.nsw_pct != null ? `${summary.nsw_pct.toFixed(1)}%` : '—'}
            color="red"
          />
          <MetricCard
            title="VIC Buyers"
            value={summary.vic_pct != null ? `${summary.vic_pct.toFixed(1)}%` : '—'}
            color="blue"
          />
          <MetricCard
            title="Other States"
            value={summary.other_state_pct != null ? `${summary.other_state_pct.toFixed(1)}%` : '—'}
          />
          <MetricCard
            title="Overseas"
            value={summary.overseas_pct != null ? `${summary.overseas_pct.toFixed(1)}%` : '—'}
          />
        </div>
      ) : (
        summaryLoading && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonBlock key={i} height={100} />)}
          </div>
        )
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* State distribution bar chart */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-base font-bold text-gray-900 mb-1">Buyer Volume by State</h3>
          <p className="text-xs text-gray-500 mb-4">Number of buyers by origin state</p>
          {originsLoading ? (
            <div className="h-56 bg-gray-100 rounded animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={stateData} layout="vertical" margin={{ top: 5, right: 20, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                <YAxis
                  dataKey="state"
                  type="category"
                  tick={{ fontSize: 12, fill: '#374151', fontWeight: 500 }}
                  tickLine={false}
                  axisLine={false}
                  width={50}
                />
                <Tooltip formatter={(value: number) => [value.toLocaleString(), 'Buyers']} />
                <Bar dataKey="count" name="Buyers" radius={[0, 3, 3, 0]}>
                  {stateData.map((entry) => (
                    <Cell
                      key={entry.state}
                      fill={STATE_COLORS[entry.state] ?? '#6b7280'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie chart of origin share */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-base font-bold text-gray-900 mb-1">Origin Share</h3>
          <p className="text-xs text-gray-500 mb-4">Proportion of buyers by origin state</p>
          {summaryLoading ? (
            <div className="h-56 bg-gray-100 rounded animate-pulse" />
          ) : pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                  labelLine={true}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={STATE_COLORS[entry.name] ?? '#9ca3af'} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Share']} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-gray-400 text-sm">
              No data for the selected period
            </div>
          )}
        </div>
      </div>

      {/* Origins table */}
      {!originsLoading && origins.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5 mt-6">
          <h3 className="text-base font-bold text-gray-900 mb-4">Buyer Detail</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-4">State</th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-4">Postcode</th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-4">Buyers</th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-4">Median Price</th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide py-2">Finance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {origins.slice(0, 20).map((o, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-4">
                      <span
                        className="inline-block px-2 py-0.5 rounded-full text-xs font-medium text-white"
                        style={{ backgroundColor: STATE_COLORS[o.purchaser_state] ?? '#6b7280' }}
                      >
                        {o.purchaser_state}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-gray-600">{o.purchaser_postcode}</td>
                    <td className="py-2.5 pr-4 text-right font-medium text-gray-900">
                      {o.buyer_count.toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 text-right text-gray-600">
                      ${o.median_price.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right text-gray-600">
                      {o.finance_share_pct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
