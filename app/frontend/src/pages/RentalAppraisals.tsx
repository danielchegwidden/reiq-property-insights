import { useQuery } from '@tanstack/react-query'
import { ClipboardList, TrendingUp, TrendingDown } from 'lucide-react'
import { api } from '../api/client'
import { useFilters } from '../store/filters'
import FilterBar from '../components/FilterBar'
import AppraisalVolumeChart from '../components/AppraisalVolumeChart'
import MetricCard from '../components/MetricCard'

function SkeletonBlock({ height = 300 }: { height?: number }) {
  return <div className="bg-white rounded-xl shadow-sm animate-pulse" style={{ height }} />
}

export default function RentalAppraisals() {
  const filters = useFilters()
  const filterParams = {
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    property_type: filters.propertyType || undefined,
    lga: filters.lga || undefined,
  }

  const { data: trendsData, isLoading } = useQuery({
    queryKey: ['appraisals', 'trends', filterParams],
    queryFn: () => api.appraisals.trends(filterParams),
  })

  const monthly = trendsData?.monthly ?? []
  const totalAppraisals = monthly.reduce((s, d) => s + d.appraisal_count, 0)
  const latestMonth = monthly[monthly.length - 1]
  const prevMonth = monthly[monthly.length - 2]
  const momChange = latestMonth && prevMonth
    ? ((latestMonth.appraisal_count - prevMonth.appraisal_count) / prevMonth.appraisal_count) * 100
    : undefined

  // Peak month
  const peakMonth = monthly.reduce(
    (best, d) => (d.appraisal_count > (best?.appraisal_count ?? 0) ? d : best),
    monthly[0]
  )

  const avgMonthly = monthly.length > 0
    ? totalAppraisals / monthly.length
    : null

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Appraisals</h1>
        <p className="text-sm text-gray-500 mt-1">
          Monthly appraisal request volumes and trend analysis
        </p>
      </div>

      <div className="mb-6">
        <FilterBar />
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {isLoading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} height={110} />)}
          </>
        ) : (
          <>
            <MetricCard
              title="Total Appraisals"
              value={totalAppraisals.toLocaleString()}
              subtitle="for selected period"
              icon={<ClipboardList size={18} />}
              color="red"
            />
            <MetricCard
              title="Monthly Average"
              value={avgMonthly != null ? avgMonthly.toFixed(0) : '—'}
              subtitle="appraisals per month"
            />
            <MetricCard
              title="Latest Month"
              value={latestMonth?.appraisal_count.toLocaleString() ?? '—'}
              trend={momChange}
              trendLabel="MoM change"
              icon={momChange != null && momChange >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
              color="navy"
            />
            <MetricCard
              title="Peak Month"
              value={peakMonth?.appraisal_count.toLocaleString() ?? '—'}
              subtitle={peakMonth?.year_month ?? ''}
              color="green"
            />
          </>
        )}
      </div>

      {/* Volume chart */}
      {isLoading ? (
        <SkeletonBlock height={300} />
      ) : (
        <AppraisalVolumeChart data={monthly} title="Monthly Appraisal Volume" />
      )}

      {/* Month-by-month table */}
      {!isLoading && monthly.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5 mt-6">
          <h3 className="text-base font-bold text-gray-900 mb-4">Monthly Detail</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-4">
                    Month
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-4">
                    Appraisals
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide py-2">
                    MoM Change
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {[...monthly].reverse().map((d, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-4 text-gray-600 font-medium">{d.year_month}</td>
                    <td className="py-2.5 pr-4 text-right font-semibold text-gray-900">
                      {d.appraisal_count.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right">
                      {d.wow_change_pct != null && d.wow_change_pct !== 0 ? (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full
                            ${d.wow_change_pct >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                        >
                          {d.wow_change_pct >= 0 ? '+' : ''}{d.wow_change_pct.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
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
