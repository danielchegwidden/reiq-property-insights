import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import type { AgentBenchmark } from '../types'

interface BenchmarkRadarProps {
  benchmark: AgentBenchmark
}

interface TooltipPayload {
  name: string
  value: number
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="text-gray-600">
          {entry.name}: <span className="font-semibold text-gray-900">{entry.value.toFixed(0)}</span>
        </div>
      ))}
    </div>
  )
}

function normalise(value: number, min: number, max: number): number {
  if (max === min) return 50
  return Math.round(((value - min) / (max - min)) * 100)
}

export default function BenchmarkRadar({ benchmark }: BenchmarkRadarProps) {
  const { agent, peers } = benchmark

  if (!agent || agent.avg_price_delta_pct == null) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-5 flex items-center justify-center h-64">
        <p className="text-sm text-gray-400">No benchmark data available for this agent yet.</p>
      </div>
    )
  }

  // Build radar data — all values normalised 0-100 so the chart is meaningful
  // Higher = better for all axes (TOM is inverted)
  const peerMaxDom = (peers.peer_p75_dom ?? 60) * 1.2
  const peerMinDom = (peers.peer_p25_dom ?? 10) * 0.5

  const agentTomScore = normalise(peerMaxDom - (agent.avg_dom ?? 30), 0, peerMaxDom - peerMinDom)
  const peerTomScore = 50

  const p25Delta = peers?.peer_p25_price_delta ?? -5
  const p75Delta = (peers?.peer_p75_price_delta ?? 8) * 1.5
  const agentDeltaScore = normalise(agent.avg_price_delta_pct ?? 0, p25Delta, p75Delta)
  const peerDeltaScore = normalise(peers?.peer_median_price_delta ?? 0, p25Delta, p75Delta)

  const volumeScore = Math.min(100, Math.round(((agent.total_transactions ?? 0) / ((peers?.peer_count ?? 1) + 1)) * 100))
  const peerVolumeScore = 50

  const deltaPercentileScore = Math.round(agent.delta_percentile ?? 50)
  const tomPercentileScore = Math.round(100 - (agent.tom_percentile ?? 50))

  const data = [
    {
      metric: 'Price Delta',
      You: agentDeltaScore,
      'Peer Median': peerDeltaScore,
    },
    {
      metric: 'Time on Market',
      You: agentTomScore,
      'Peer Median': peerTomScore,
    },
    {
      metric: 'Volume',
      You: volumeScore,
      'Peer Median': peerVolumeScore,
    },
    {
      metric: 'Delta Rank',
      You: deltaPercentileScore,
      'Peer Median': 50,
    },
    {
      metric: 'TOM Rank',
      You: tomPercentileScore,
      'Peer Median': 50,
    },
  ]

  return (
    <div className="bg-white rounded-xl shadow-sm p-5">
      <h3 className="text-base font-bold text-gray-900 mb-1">Performance Radar</h3>
      <p className="text-xs text-gray-500 mb-4">
        Your metrics vs peer median — higher is better across all axes
      </p>

      <ResponsiveContainer width="100%" height={300}>
        <RadarChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
          <PolarGrid stroke="#e5e7eb" />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fontSize: 12, fill: '#374151', fontWeight: 500 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickCount={4}
          />
          <Radar
            name="Peer Median"
            dataKey="Peer Median"
            stroke="#9ca3af"
            fill="#9ca3af"
            fillOpacity={0.2}
            strokeWidth={1.5}
          />
          <Radar
            name="You"
            dataKey="You"
            stroke="#C8102E"
            fill="#C8102E"
            fillOpacity={0.25}
            strokeWidth={2}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Tooltip content={<CustomTooltip />} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
