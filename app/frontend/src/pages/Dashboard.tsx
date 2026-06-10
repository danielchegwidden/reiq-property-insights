import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  Clock,
  CreditCard,
  BarChart2,
  User,
  Building2,
  MapPin,
  Newspaper,
  ClipboardList,
  ArrowRight,
  Info,
} from 'lucide-react'
import { api } from '../api/client'
import { usePersona } from '../store/persona'
import MetricCard from '../components/MetricCard'

const MODULE_CARDS = [
  {
    path: '/market',
    icon: TrendingUp,
    title: 'Market Insights',
    description: 'Price delta analysis, time on market, Queensland-wide trends',
    color: 'text-reiq-red',
    bg: 'bg-red-50',
  },
  {
    path: '/agent',
    icon: User,
    title: 'Agent Benchmark',
    description: 'Your performance vs peer agents in your LGA',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
  },
  {
    path: '/agency',
    icon: Building2,
    title: 'Agency Benchmark',
    description: 'Agency-level metrics and competitive positioning',
    color: 'text-green-600',
    bg: 'bg-green-50',
  },
  {
    path: '/buyers',
    icon: MapPin,
    title: 'Buyer Origins',
    description: 'Where buyers are coming from across Queensland',
    color: 'text-orange-600',
    bg: 'bg-orange-50',
  },
  {
    path: '/finance',
    icon: CreditCard,
    title: 'Finance Analytics',
    description: 'Financed vs cash purchase trends and breakdowns',
    color: 'text-purple-600',
    bg: 'bg-purple-50',
  },
  {
    path: '/appraisals',
    icon: ClipboardList,
    title: 'Appraisals',
    description: 'Rental and sales appraisal volume trends',
    color: 'text-teal-600',
    bg: 'bg-teal-50',
  },
  {
    path: '/media',
    icon: Newspaper,
    title: 'Media Portal',
    description: 'Aggregated headline stats for media publication',
    color: 'text-gray-600',
    bg: 'bg-gray-100',
  },
]

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5 animate-pulse">
      <div className="h-3 bg-gray-200 rounded w-1/2 mb-4" />
      <div className="h-8 bg-gray-200 rounded w-1/3 mb-3" />
      <div className="h-3 bg-gray-200 rounded w-2/3" />
    </div>
  )
}

export default function Dashboard() {
  const { persona } = usePersona()
  const { data: summaryData, isLoading } = useQuery({
    queryKey: ['market', 'summary'],
    queryFn: () => api.market.summary(),
  })

  const { data: agentBenchmarkData } = useQuery({
    queryKey: ['agent', 'benchmark'],
    queryFn: () => api.agent.benchmark(),
    enabled: persona.type === 'agent',
  })

  const today = format(new Date(), 'EEEE, d MMMM yyyy')
  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })()

  const displayName =
    persona.type === 'agent'
      ? persona.agentName ?? 'Agent'
      : persona.type === 'agency'
      ? persona.agencyName ?? 'Agency'
      : 'Media User'

  const summary = summaryData?.current
  const prev = summaryData?.previous

  const deltaTrend = summary && prev?.median_price_delta_pct != null
    ? summary.median_price_delta_pct - prev.median_price_delta_pct
    : undefined
  const tomTrend = summary && prev?.median_days_on_market != null
    ? -(summary.median_days_on_market - prev.median_days_on_market)  // negative change in TOM is good
    : undefined
  const financeTrend = summary && prev?.finance_share_pct != null
    ? summary.finance_share_pct - prev.finance_share_pct
    : undefined

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {greeting}, {displayName}
        </h1>
        <p className="text-sm text-gray-500 mt-1">{today}</p>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {isLoading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <MetricCard
              title="Median Price Delta"
              value={summary?.median_price_delta_pct != null ? `${summary.median_price_delta_pct >= 0 ? '+' : ''}${summary.median_price_delta_pct.toFixed(1)}%` : '—'}
              trend={deltaTrend}
              trendLabel="vs prior period"
              icon={<TrendingUp size={18} />}
              color="red"
            />
            <MetricCard
              title="Median Days on Market"
              value={summary?.median_days_on_market != null ? `${summary.median_days_on_market} days` : '—'}
              trend={tomTrend}
              trendLabel="vs prior period"
              icon={<Clock size={18} />}
              color="navy"
            />
            <MetricCard
              title="Finance Share"
              value={summary?.finance_share_pct != null ? `${summary.finance_share_pct.toFixed(1)}%` : '—'}
              trend={financeTrend}
              trendLabel="vs prior period"
              icon={<CreditCard size={18} />}
              color="blue"
            />
            <MetricCard
              title="Total Transactions"
              value={summary?.total_transactions != null ? summary.total_transactions.toLocaleString() : '—'}
              subtitle="trailing 12 months"
              icon={<BarChart2 size={18} />}
              color="green"
            />
          </>
        )}
      </div>

      {/* REIQ differentiator callout */}
      <div className="border-l-4 border-l-reiq-red bg-red-50 rounded-r-xl px-5 py-4 mb-8 flex gap-3">
        <Info size={18} className="text-reiq-red flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-reiq-red">REIQ's unique advantage</p>
          <p className="text-sm text-gray-700 mt-1">
            REIQ holds both <span className="font-semibold">listing price</span> AND{' '}
            <span className="font-semibold">final sale price</span> data from the same form — the
            only organisation in Queensland with this insight. This enables true price delta
            analysis unavailable anywhere else.
          </p>
        </div>
      </div>

      {/* Agent persona: personal performance panel */}
      {persona.type === 'agent' && agentBenchmarkData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-8">
          <h2 className="text-base font-bold text-gray-900 mb-4">Your Performance This Month</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-reiq-navy">
                {(agentBenchmarkData.agent.avg_price_delta_pct ?? 0) >= 0 ? '+' : ''}
                {(agentBenchmarkData.agent.avg_price_delta_pct ?? 0).toFixed(1)}%
              </div>
              <div className="text-xs text-gray-500 mt-1">Avg Price Delta</div>
              <div className="text-xs text-gray-400">
                Peer: {(agentBenchmarkData.peers.peer_median_price_delta ?? 0) >= 0 ? '+' : ''}
                {(agentBenchmarkData.peers.peer_median_price_delta ?? 0).toFixed(1)}%
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-reiq-navy">
                {(agentBenchmarkData.agent.avg_dom ?? 0).toFixed(0)} days
              </div>
              <div className="text-xs text-gray-500 mt-1">Avg Days on Market</div>
              <div className="text-xs text-gray-400">
                Peer: {(agentBenchmarkData.peers.peer_median_dom ?? 0).toFixed(0)} days
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-reiq-navy">
                {agentBenchmarkData.agent.total_transactions}
              </div>
              <div className="text-xs text-gray-500 mt-1">Transactions</div>
              <div className="text-xs text-gray-400">
                {agentBenchmarkData.peers.peer_count} peers in LGA
              </div>
            </div>
            <div className="text-center">
              <div
                className={`text-2xl font-bold ${
                  agentBenchmarkData.agent.delta_percentile >= 75
                    ? 'text-green-600'
                    : agentBenchmarkData.agent.delta_percentile >= 50
                    ? 'text-reiq-navy'
                    : 'text-orange-500'
                }`}
              >
                Top {(100 - (agentBenchmarkData.agent.delta_percentile ?? 0)).toFixed(0)}%
              </div>
              <div className="text-xs text-gray-500 mt-1">Delta Ranking</div>
              <div className="text-xs text-gray-400">{agentBenchmarkData.agent.lga}</div>
            </div>
          </div>
          <div className="mt-4 text-right">
            <Link
              to="/agent"
              className="inline-flex items-center gap-1.5 text-sm text-reiq-red font-medium hover:underline"
            >
              Full benchmark report <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* Quick navigation */}
      <h2 className="text-base font-bold text-gray-900 mb-4">Analysis Modules</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MODULE_CARDS.map(({ path, icon: Icon, title, description, color, bg }) => (
          <Link
            key={path}
            to={path}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md hover:border-gray-200 transition-all group"
          >
            <div className={`inline-flex p-2.5 rounded-lg ${bg} mb-3`}>
              <Icon size={20} className={color} />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1 group-hover:text-reiq-red transition-colors">
              {title}
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">{description}</p>
            <div className="mt-3 flex items-center gap-1 text-xs text-reiq-red font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              Open <ArrowRight size={12} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
