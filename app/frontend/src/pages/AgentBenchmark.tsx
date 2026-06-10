import { useQuery } from '@tanstack/react-query'
import { Lock, TrendingUp, Clock, Award, Users } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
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

function LockedView() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-6">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
        <Lock size={28} className="text-gray-400" />
      </div>
      <h2 className="text-xl font-bold text-gray-900">Agent Benchmark</h2>
      <p className="text-sm text-gray-500 max-w-sm">
        This section is available to agent and agency personas only. Switch your persona to access
        individual performance data.
      </p>
    </div>
  )
}

function SkeletonBlock({ height = 300 }: { height?: number }) {
  return <div className="bg-white rounded-xl shadow-sm animate-pulse" style={{ height }} />
}

export default function AgentBenchmark() {
  const { persona } = usePersona()

  const { data: benchmark, isLoading: benchLoading } = useQuery({
    queryKey: ['agent', 'benchmark'],
    queryFn: () => api.agent.benchmark(),
    enabled: persona.type === 'agent' || persona.type === 'agency',
  })

  const { data: metricsData, isLoading: metricsLoading } = useQuery({
    queryKey: ['agent', 'metrics'],
    queryFn: () => api.agent.metrics(),
    enabled: persona.type === 'agent' || persona.type === 'agency',
  })

  if (persona.type === 'media') return <LockedView />

  const monthly = metricsData?.monthly ?? []
  const agent = benchmark?.agent
  const peers = benchmark?.peers

  const hasData = agent && agent.avg_price_delta_pct != null
  const deltaRank = hasData ? Math.round(100 - (agent.delta_percentile ?? 50)) : null
  const tomRank = hasData ? Math.round(agent.tom_percentile ?? 50) : null

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Agent Benchmark</h1>
        <p className="text-sm text-gray-500 mt-1">
          {persona.agentName ?? 'Your'} performance vs peers
          {agent?.lga ? ` in ${agent.lga}` : ''}
        </p>
      </div>

      {/* Percentile callout cards */}
      {!benchLoading && hasData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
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
            value={agent.total_transactions}
            subtitle={`${peers?.peer_count ?? 0} agents in peer group`}
            icon={<Users size={18} />}
            color="blue"
          />
          <MetricCard
            title="Delta Ranking"
            value={deltaRank !== null ? `Top ${deltaRank}%` : '—'}
            subtitle="Price delta vs peers"
            icon={<Award size={18} />}
            color={deltaRank !== null && deltaRank <= 25 ? 'green' : 'navy'}
          />
        </div>
      )}

      {benchLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} height={110} />
          ))}
        </div>
      )}

      {/* Rank callouts */}
      {!benchLoading && hasData && deltaRank !== null && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div
            className={`rounded-xl p-4 flex items-center gap-3 ${
              deltaRank <= 25 ? 'bg-green-50 border border-green-100' : 'bg-blue-50 border border-blue-100'
            }`}
          >
            <Award size={20} className={deltaRank <= 25 ? 'text-green-600' : 'text-blue-600'} />
            <p className="text-sm font-medium text-gray-800">
              You are in the{' '}
              <span className="font-bold">top {deltaRank}%</span> of agents in{' '}
              <span className="font-bold">{agent.lga}</span> for price delta performance.
            </p>
          </div>
          {tomRank !== null && (
            <div
              className={`rounded-xl p-4 flex items-center gap-3 ${
                tomRank <= 25 ? 'bg-green-50 border border-green-100' : 'bg-orange-50 border border-orange-100'
              }`}
            >
              <Clock size={20} className={tomRank <= 25 ? 'text-green-600' : 'text-orange-500'} />
              <p className="text-sm font-medium text-gray-800">
                Your time on market ranks in the{' '}
                <span className="font-bold">top {100 - tomRank}%</span> — you sell faster than{' '}
                <span className="font-bold">{100 - tomRank}%</span> of your peers.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Radar + monthly charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          {benchLoading ? (
            <SkeletonBlock height={350} />
          ) : benchmark ? (
            <BenchmarkRadar benchmark={benchmark} />
          ) : null}
        </div>

        {/* Price delta monthly trend */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-base font-bold text-gray-900 mb-1">Price Delta Trend</h3>
          <p className="text-xs text-gray-500 mb-4">Your monthly price delta vs peer median</p>
          {metricsLoading ? (
            <div className="h-56 bg-gray-100 rounded animate-pulse" />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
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
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [`${value.toFixed(2)}%`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={0} stroke="#e5e7eb" strokeDasharray="4 2" />
                <Line
                  type="monotone"
                  dataKey="median_price_delta_pct"
                  name="Your Delta"
                  stroke="#C8102E"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* TOM trend */}
      <div className="bg-white rounded-xl shadow-sm p-5">
        <h3 className="text-base font-bold text-gray-900 mb-1">Time on Market Trend</h3>
        <p className="text-xs text-gray-500 mb-4">Your monthly median days on market</p>
        {metricsLoading ? (
          <div className="h-56 bg-gray-100 rounded animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height={230}>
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
                tickFormatter={(v) => `${v}d`}
                tick={{ fontSize: 11, fill: '#6b7280' }}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <Tooltip formatter={(value: number, name: string) => [`${value.toFixed(0)} days`, name]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="median_days_on_market"
                name="Your Days on Market"
                stroke="#1A2344"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
