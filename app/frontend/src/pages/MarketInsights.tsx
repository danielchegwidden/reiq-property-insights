import { useQuery } from '@tanstack/react-query'
import { Info } from 'lucide-react'
import { api } from '../api/client'
import { useFilters } from '../store/filters'
import FilterBar from '../components/FilterBar'
import PriceDeltaChart from '../components/PriceDeltaChart'
import PriceDeltaHistogram from '../components/PriceDeltaHistogram'
import TimeOnMarketChart from '../components/TimeOnMarketChart'
import type { MonthlyPriceDelta } from '../types'

const BUCKETS = ['< -10%', '-10 to -5%', '-5 to 0%', '0 to +5%', '+5 to +10%', '> +10%']

function computeBuckets(data: MonthlyPriceDelta[]) {
  const counts = Object.fromEntries(BUCKETS.map((b) => [b, 0]))
  data.forEach((d) => {
    const v = d.median_price_delta_pct
    if (v < -10) counts['< -10%']++
    else if (v < -5) counts['-10 to -5%']++
    else if (v < 0) counts['-5 to 0%']++
    else if (v < 5) counts['0 to +5%']++
    else if (v < 10) counts['+5 to +10%']++
    else counts['> +10%']++
  })
  return BUCKETS.map((bucket) => ({ bucket, count: counts[bucket] }))
}

function SkeletonBlock({ height = 320 }: { height?: number }) {
  return (
    <div
      className="bg-white rounded-xl shadow-sm animate-pulse"
      style={{ height }}
    />
  )
}

export default function MarketInsights() {
  const filters = useFilters()
  const filterParams = {
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    property_type: filters.propertyType || undefined,
    lga: filters.lga || undefined,
  }

  const { data: pdData, isLoading: pdLoading } = useQuery({
    queryKey: ['market', 'price-delta', filterParams],
    queryFn: () => api.market.priceDelta(filterParams),
  })

  const { data: tomData, isLoading: tomLoading } = useQuery({
    queryKey: ['market', 'time-on-market', filterParams],
    queryFn: () => api.market.timeOnMarket(filterParams),
  })

  const monthly = pdData?.monthly ?? []
  const tomMonthly = tomData?.monthly ?? []
  const buckets = computeBuckets(monthly)

  // Summary stats for the table
  const totalTx = monthly.reduce((s, d) => s + d.transaction_count, 0)
  const medianDelta =
    monthly.length > 0
      ? monthly.reduce((s, d) => s + d.median_price_delta_pct, 0) / monthly.length
      : null
  const medianTom =
    tomMonthly.length > 0
      ? tomMonthly.reduce((s, d) => s + d.median_dom, 0) / tomMonthly.length
      : null

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Market Insights</h1>
        <p className="text-sm text-gray-500 mt-1">
          Queensland real estate price delta and time on market analysis
        </p>
      </div>

      {/* REIQ differentiator banner */}
      <div className="flex items-start gap-3 bg-reiq-red text-white rounded-xl px-5 py-4 mb-6">
        <Info size={18} className="flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-sm">REIQ's Unique Data Advantage</p>
          <p className="text-sm mt-1 text-red-100">
            REIQ is the only organisation in Queensland that captures both the{' '}
            <span className="font-semibold text-white">listing price</span> and the{' '}
            <span className="font-semibold text-white">final sale price</span> on the same form.
            This enables genuine price delta analysis — the difference between what a property was
            listed for versus what it actually sold for — unavailable anywhere else.
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="mb-6">
        <FilterBar />
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          {pdLoading ? (
            <SkeletonBlock height={370} />
          ) : (
            <PriceDeltaChart data={monthly} title="Price Delta: List vs Sale Price" />
          )}
        </div>
        <div className="lg:col-span-1">
          {pdLoading ? (
            <SkeletonBlock height={280} />
          ) : (
            <PriceDeltaHistogram data={buckets} title="Delta Distribution" />
          )}
        </div>
      </div>

      {/* Time on Market */}
      <div className="mb-6">
        {tomLoading ? <SkeletonBlock height={320} /> : <TimeOnMarketChart data={tomMonthly} />}
      </div>

      {/* Summary stats table */}
      {!pdLoading && !tomLoading && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-base font-bold text-gray-900 mb-4">Period Summary</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide py-2 pr-6">
                    Metric
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wide py-2">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                <tr>
                  <td className="py-3 pr-6 text-gray-600">Median Price Delta</td>
                  <td className="py-3 text-right font-semibold text-gray-900">
                    {medianDelta != null ? (
                      <span className={medianDelta >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {medianDelta >= 0 ? '+' : ''}{medianDelta.toFixed(2)}%
                      </span>
                    ) : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-6 text-gray-600">Median Time on Market</td>
                  <td className="py-3 text-right font-semibold text-gray-900">
                    {medianTom != null ? `${medianTom.toFixed(1)} days` : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-6 text-gray-600">Total Transactions</td>
                  <td className="py-3 text-right font-semibold text-gray-900">
                    {totalTx > 0 ? totalTx.toLocaleString() : '—'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-6 text-gray-600">Months in Period</td>
                  <td className="py-3 text-right font-semibold text-gray-900">
                    {monthly.length}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
