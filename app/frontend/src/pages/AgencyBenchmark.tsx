import { useQuery } from '@tanstack/react-query'
import { Building2, TrendingUp, Clock, Users, Award } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { format, parse } from 'date-fns'
import { api } from '../api/client'
import { usePersona } from '../store/persona'
import BenchmarkRadar from '../components/BenchmarkRadar'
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

export default function AgencyBenchmark() {
  const { persona } = usePersona()
  const agencyId = persona.agencyId ?? 'demo-agency-001'

  const { data: benchmark, isLoading: benchLoading } = useQuery({
    queryKey: ['agency', 'benchmark', agencyId],
    queryFn: () => api.agency.benchmark(agencyId),
  })

  const { data: metricsData, isLoading: metricsLoading } = useQuery({
    queryKey: ['agency', 'metrics', agencyId],
    queryFn: () => api.agency.metrics(agencyId),
  })

  const monthly = metricsData?.monthly ?? []
  const agent = benchmark?.agent
  const peers = benchmark?.peers
  const hasData = agent && agent.avg_price_delta_pct != null

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Agency Benchmark</h1>
        <p className="text-sm text-gray-500 mt-1">
          {persona.agencyName ?? 'Agency'} performance vs peer agencies
        </p>
      </div>

      {/* KPI tiles */}
      {!benchLoading && hasData ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <MetricCard
            title="Avg Price Delta"
            value={`${(agent.avg_price_delta_pct ?? 0) >= 0 ? '+' : ''}${(agent.avg_price_delta_pct ?? 0).toFixed(1)}%`}
            subtitle={`Peer median: ${(peers?.peer_median_price_delta ?? 0).toFixed(1)}%`}
            icon={<TrendingUp size={18} />}
            color={(agent.avg_price_delta_pct ?? 0) >= 0 ? 'green' : 'red'}
          />
          <MetricCard
            title="Avg Days on Market"
            value={`${(agent.avg_dom ?? 0).toFixed(0)} days`}
            subtitle={`Peer median: ${(peers?.peer_median_dom ?? 0).toFixed(0)} days`}
            icon={<Clock size={18} />}
            color="navy"
          />
          <MetricCard
            title="Total Transactions"
            value={agent.total_transactions ?? '—'}
            subtitle={`${peers?.peer_count ?? 0} agencies in peer group`}
            icon={<Users size={18} />}
            color="blue"
          />
          <MetricCard
            title="Delta Rank"
            value={`Top ${(100 - (agent.delta_percentile ?? 50)).toFixed(0)}%`}
            subtitle={`LGA: ${agent.lga ?? ''}`}
            icon={<Award size={18} />}
            color="green"
          />
        </div>
      ) : (
        benchLoading && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} height={110} />)}
          </div>
        )
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          {benchLoading ? (
            <SkeletonBlock height={350} />
          ) : benchmark ? (
            <BenchmarkRadar benchmark={benchmark} />
          ) : null}
        </div>

        {/* Monthly price delta bar chart */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-base font-bold text-gray-900 mb-1">Monthly Price Delta</h3>
          <p className="text-xs text-gray-500 mb-4">Agency price delta by month</p>
          {metricsLoading ? (
            <div className="h-56 bg-gray-100 rounded animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={monthly.map((d) => ({ ...d, ym: formatYM(d.year_month) }))}
                margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis
                  dataKey="ym"
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e5e7eb' }}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip formatter={(value: number) => [`${value.toFixed(2)}%`, 'Price Delta']} />
                <ReferenceLine y={0} stroke="#e5e7eb" strokeDasharray="4 2" />
                <Bar
                  dataKey="median_price_delta_pct"
                  name="Price Delta"
                  radius={[3, 3, 0, 0]}
                  fill="#1A2344"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Agency info box */}
      {!benchLoading && hasData && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2.5 bg-green-50 rounded-lg">
              <Building2 size={20} className="text-green-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">{persona.agencyName}</h3>
              <p className="text-xs text-gray-500">{agent.lga} — {agent.property_type}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-gray-500 mb-0.5">P25 Price Delta (peers)</p>
              <p className="text-sm font-semibold text-gray-900">
                {(peers?.peer_p25_price_delta ?? 0).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-0.5">P75 Price Delta (peers)</p>
              <p className="text-sm font-semibold text-gray-900">
                {(peers?.peer_p75_price_delta ?? 0).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-0.5">P25 DOM (peers)</p>
              <p className="text-sm font-semibold text-gray-900">
                {(peers?.peer_p25_dom ?? 0).toFixed(0)} days
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
