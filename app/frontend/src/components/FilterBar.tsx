import { RotateCcw } from 'lucide-react'
import { useFilters } from '../store/filters'
import { PROPERTY_TYPES, QLD_LGAS } from '../types'

export default function FilterBar() {
  const { dateFrom, dateTo, propertyType, lga, setFilter, resetFilters } = useFilters()

  return (
    <div className="bg-white border border-gray-200 rounded-xl px-5 py-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-4">
        {/* Date from */}
        <div className="flex flex-col gap-1 min-w-[140px]">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setFilter('dateFrom', e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-reiq-red focus:border-transparent transition-shadow"
          />
        </div>

        {/* Date to */}
        <div className="flex flex-col gap-1 min-w-[140px]">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setFilter('dateTo', e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-reiq-red focus:border-transparent transition-shadow"
          />
        </div>

        {/* Property type */}
        <div className="flex flex-col gap-1 min-w-[180px]">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Property Type
          </label>
          <select
            value={propertyType}
            onChange={(e) => setFilter('propertyType', e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-reiq-red focus:border-transparent bg-white transition-shadow"
          >
            <option value="">All Types</option>
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt.value} value={pt.value}>
                {pt.label}
              </option>
            ))}
          </select>
        </div>

        {/* LGA */}
        <div className="flex flex-col gap-1 min-w-[180px]">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">LGA</label>
          <select
            value={lga}
            onChange={(e) => setFilter('lga', e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-reiq-red focus:border-transparent bg-white transition-shadow"
          >
            <option value="">All LGAs</option>
            {QLD_LGAS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {/* Reset */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-transparent uppercase tracking-wide select-none">
            Reset
          </label>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors font-medium"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>
    </div>
  )
}
