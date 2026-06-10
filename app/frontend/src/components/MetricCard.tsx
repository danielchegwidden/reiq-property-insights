import React from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface MetricCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: number
  trendLabel?: string
  icon?: React.ReactNode
  color?: 'red' | 'navy' | 'green' | 'blue'
}

const COLOR_BORDER: Record<string, string> = {
  red: 'border-l-4 border-l-reiq-red',
  navy: 'border-l-4 border-l-reiq-navy',
  green: 'border-l-4 border-l-green-500',
  blue: 'border-l-4 border-l-blue-500',
}

const COLOR_ICON_BG: Record<string, string> = {
  red: 'bg-red-50 text-reiq-red',
  navy: 'bg-blue-50 text-reiq-navy',
  green: 'bg-green-50 text-green-600',
  blue: 'bg-blue-50 text-blue-600',
}

export default function MetricCard({
  title,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
  color,
}: MetricCardProps) {
  const borderClass = color ? COLOR_BORDER[color] : ''
  const iconBgClass = color ? COLOR_ICON_BG[color] : 'bg-gray-50 text-gray-500'

  const trendPositive = trend !== undefined && trend >= 0
  const trendNegative = trend !== undefined && trend < 0

  return (
    <div
      className={`bg-white rounded-xl shadow-sm p-5 flex flex-col gap-3 ${borderClass}`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between">
        <span className="text-sm font-semibold text-gray-500 leading-tight">{title}</span>
        {icon && (
          <div className={`p-2 rounded-lg ${iconBgClass}`}>
            {icon}
          </div>
        )}
      </div>

      {/* Main value */}
      <div className="text-3xl font-bold text-gray-900 leading-none tracking-tight">
        {value}
      </div>

      {/* Bottom row: trend + subtitle */}
      <div className="flex items-center gap-3 flex-wrap">
        {trend !== undefined && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full
              ${trendPositive ? 'bg-green-100 text-green-700' : ''}
              ${trendNegative ? 'bg-red-100 text-red-700' : ''}
            `}
          >
            {trendPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {trendPositive ? '+' : ''}{trend?.toFixed(1)}%
          </span>
        )}
        {trendLabel && (
          <span className="text-xs text-gray-400">{trendLabel}</span>
        )}
        {subtitle && !trendLabel && (
          <span className="text-xs text-gray-400">{subtitle}</span>
        )}
      </div>
    </div>
  )
}
