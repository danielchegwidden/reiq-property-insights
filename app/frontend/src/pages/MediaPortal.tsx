import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Lock, Newspaper, TrendingUp, Clock, CreditCard, BarChart2 } from 'lucide-react'
import { api } from '../api/client'
import { usePersona } from '../store/persona'
import { PROPERTY_TYPES, QLD_LGAS } from '../types'
import ExportButton from '../components/ExportButton'
import MetricCard from '../components/MetricCard'

const QUARTERS = [
  { value: '', label: 'All Quarters' },
  { value: 'Q1', label: 'Q1 (Jan–Mar)' },
  { value: 'Q2', label: 'Q2 (Apr–Jun)' },
  { value: 'Q3', label: 'Q3 (Jul–Sep)' },
  { value: 'Q4', label: 'Q4 (Oct–Dec)' },
]

function LockedOverlay() {
  return (
    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 rounded-xl gap-4">
      <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center">
        <Lock size={24} className="text-gray-400" />
      </div>
      <div className="text-center">
        <p className="text-base font-bold text-gray-900">Media Access Only</p>
        <p className="text-sm text-gray-500 mt-1 max-w-xs">
          Switch to the Media Portal persona to access aggregated headline statistics.
        </p>
      </div>
    </div>
  )
}

function SkeletonBlock({ height = 110 }: { height?: number }) {
  return <div className="bg-white rounded-xl shadow-sm animate-pulse" style={{ height }} />
}

export default function MediaPortal() {
  const { persona } = usePersona()
  const isMedia = persona.type === 'media'

  const [quarter, setQuarter] = useState('')
  const [lga, setLga] = useState('')
  const [propertyType, setPropertyType] = useState('')

  const queryParams: Record<string, string> = {}
  if (quarter) queryParams.quarter = quarter
  if (lga) queryParams.lga = lga
  if (propertyType) queryParams.property_type = propertyType

  const { data: summaryData, isLoading } = useQuery({
    queryKey: ['media', 'summary', queryParams],
    queryFn: () => api.media.summary(queryParams),
    enabled: isMedia,
  })

  const exportUrl = `/api/media/export.csv?${new URLSearchParams(queryParams).toString()}`

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Newspaper size={20} className="text-reiq-red" />
            <h1 className="text-2xl font-bold text-gray-900">Media Portal</h1>
          </div>
          <p className="text-sm text-gray-500">
            Aggregated Queensland real estate statistics for media publication — no PII
          </p>
        </div>
        {isMedia && (
          <ExportButton href={exportUrl} label="Export CSV" />
        )}
      </div>

      {/* REIQ headline stats intro box */}
      <div className="bg-reiq-navy text-white rounded-xl p-5 mb-6">
        <h2 className="text-lg font-bold mb-2">QLD Market Headline Stats</h2>
        <p className="text-sm text-blue-200">
          The following data is derived exclusively from REIQ member activity across Queensland.
          All figures are aggregated and contain no personally identifiable information. Suitable
          for press release, media briefing, and publication.
        </p>
      </div>

      {/* Filters */}
      <div className="relative">
        {!isMedia && <LockedOverlay />}
        <div className={!isMedia ? 'filter blur-sm pointer-events-none select-none' : ''}>
          {/* Filter row */}
          <div className="bg-white border border-gray-200 rounded-xl px-5 py-4 shadow-sm mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-1 min-w-[160px]">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Quarter
                </label>
                <select
                  value={quarter}
                  onChange={(e) => setQuarter(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-reiq-red"
                >
                  {QUARTERS.map((q) => (
                    <option key={q.value} value={q.value}>
                      {q.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 min-w-[180px]">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">LGA</label>
                <select
                  value={lga}
                  onChange={(e) => setLga(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-reiq-red"
                >
                  <option value="">All LGAs</option>
                  {QLD_LGAS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 min-w-[180px]">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Property Type
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-reiq-red"
                >
                  <option value="">All Types</option>
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt.value} value={pt.value}>{pt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Stats tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {isLoading ? (
              <>
                <SkeletonBlock />
                <SkeletonBlock />
                <SkeletonBlock />
                <SkeletonBlock />
              </>
            ) : summaryData ? (
              <>
                <MetricCard
                  title="Median Price Delta"
                  value={summaryData.median_price_delta_pct != null ? `${summaryData.median_price_delta_pct >= 0 ? '+' : ''}${summaryData.median_price_delta_pct.toFixed(2)}%` : '—'}
                  icon={<TrendingUp size={18} />}
                  color="red"
                />
                <MetricCard
                  title="Median Days on Market"
                  value={summaryData.median_days_on_market != null ? `${summaryData.median_days_on_market} days` : '—'}
                  icon={<Clock size={18} />}
                  color="navy"
                />
                <MetricCard
                  title="Finance Share"
                  value={summaryData.finance_share_pct != null ? `${summaryData.finance_share_pct.toFixed(1)}%` : '—'}
                  icon={<CreditCard size={18} />}
                  color="blue"
                />
                <MetricCard
                  title="Total Transactions"
                  value={summaryData.total_transactions != null ? summaryData.total_transactions.toLocaleString() : '—'}
                  icon={<BarChart2 size={18} />}
                  color="green"
                />
              </>
            ) : isMedia ? (
              <div className="col-span-4 text-center py-12 text-gray-400 text-sm">
                No data available for the selected filters.
              </div>
            ) : null}
          </div>

          {/* Press-ready summary */}
          {summaryData?.median_price_delta_pct != null && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-base font-bold text-gray-900 mb-3">
                Press-Ready Summary
              </h3>
              <div className="prose prose-sm text-gray-700 max-w-none">
                <p className="leading-relaxed">
                  According to data from the Real Estate Institute of Queensland (REIQ),{' '}
                  {lga ? `the ${lga} market ` : 'the Queensland market '}
                  recorded a median sale price{' '}
                  <strong>
                    {summaryData.median_price_delta_pct >= 0 ? 'above' : 'below'} listing price by{' '}
                    {Math.abs(summaryData.median_price_delta_pct).toFixed(2)}%
                  </strong>
                  {propertyType ? ` for ${PROPERTY_TYPES.find((p) => p.value === propertyType)?.label ?? propertyType} properties` : ''}
                  {quarter ? ` in ${quarter}` : ''}.
                </p>
                <p className="leading-relaxed mt-3">
                  Properties sold in a median of{' '}
                  <strong>{summaryData.median_days_on_market} days</strong>, with{' '}
                  <strong>{(summaryData.finance_share_pct ?? 0).toFixed(1)}%</strong> of purchases
                  completed with finance. The dataset covers{' '}
                  <strong>{(summaryData.total_transactions ?? 0).toLocaleString()}</strong> transactions.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
