import { useState, useMemo, useCallback } from 'react'
import type { Shot, BudgetState } from '@/types'
import {
  estimateBudget,
  formatCurrency,
  getCostCategoryLabel,
  getCostCategoryColor,
} from '@/services/budgetEstimator'
import {
  SCENE_SCALE_CONFIG,
  LIGHTING_DEMAND_CONFIG,
  COSTUME_COMPLEXITY_CONFIG,
  VFX_DEMAND_CONFIG,
} from '@/data/budgetConfig'

interface BudgetSystemProps {
  shots: Shot[]
  onShotClick?: (shotId: string) => void
  activeShotId?: string | null
  onShowComparison?: () => void
  budgetLimit: number | null
  setBudgetLimit: (v: number | null) => void
  budgetLimitInput: string
  setBudgetLimitInput: (v: string) => void
}

export function BudgetSystem({
  shots,
  onShotClick,
  activeShotId,
  onShowComparison,
  budgetLimit,
  setBudgetLimit,
  budgetLimitInput,
  setBudgetLimitInput,
}: BudgetSystemProps) {
  const [expandedShotId, setExpandedShotId] = useState<string | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(true)

  const budgetState = useMemo((): BudgetState => {
    return estimateBudget(shots, budgetLimit, [])
  }, [shots, budgetLimit])

  const { shotBudgets, totalBudget, trendHistory, suggestions, isOverBudget, overBudgetAmount } = budgetState

  const categoryTotals = useMemo(() => {
    return shotBudgets.reduce(
      (acc, sb) => {
        acc.actor += sb.breakdown.actorCost
        acc.location += sb.breakdown.locationCost
        acc.lighting += sb.breakdown.lightingCost
        acc.costume += sb.breakdown.costumeCost
        acc.vfx += sb.breakdown.vfxCost
        acc.crew += sb.breakdown.crewCost
        acc.equipment += sb.breakdown.equipmentCost
        return acc
      },
      { actor: 0, location: 0, lighting: 0, costume: 0, vfx: 0, crew: 0, equipment: 0 },
    )
  }, [shotBudgets])

  const pieChartData = useMemo(() => {
    const entries = Object.entries(categoryTotals)
      .filter(([, value]) => value > 0)
      .sort((a, b) => b[1] - a[1])

    const total = entries.reduce((sum, [, value]) => sum + value, 0)
    let cumulative = 0

    return entries.map(([type, value]) => {
      const percentage = total > 0 ? (value / total) * 100 : 0
      const startAngle = cumulative * 3.6
      cumulative += percentage
      const endAngle = cumulative * 3.6

      return {
        type,
        value,
        percentage,
        startAngle,
        endAngle,
        color: getCostCategoryColor(type),
        label: getCostCategoryLabel(type),
      }
    })
  }, [categoryTotals])

  const trendChartData = useMemo(() => {
    if (trendHistory.length === 0) return null

    const width = 900
    const height = 280
    const padding = { top: 40, right: 30, bottom: 50, left: 70 }
    const innerWidth = width - padding.left - padding.right
    const innerHeight = height - padding.top - padding.bottom

    const maxBudget = Math.max(...trendHistory.map((t) => t.cumulativeBudget)) * 1.1
    const minBudget = 0

    const points = trendHistory.map((point, i) => {
      const xRatio = trendHistory.length <= 1 ? 0.5 : i / (trendHistory.length - 1)
      const x = padding.left + xRatio * innerWidth
      const yRatio = maxBudget === minBudget ? 0.5 : (point.cumulativeBudget - minBudget) / (maxBudget - minBudget)
      const y = padding.top + innerHeight - yRatio * innerHeight

      const barHeight = (point.shotBudget / maxBudget) * innerHeight

      return {
        ...point,
        x,
        y,
        barHeight,
        barY: padding.top + innerHeight - barHeight,
      }
    })

    const areaPath = points.length >= 2
      ? `M ${points[0].x} ${padding.top + innerHeight} L ${points.map((p) => `${p.x} ${p.y}`).join(' L ')} L ${points[points.length - 1].x} ${padding.top + innerHeight} Z`
      : ''

    const linePath = points.length >= 2
      ? `M ${points.map((p) => `${p.x} ${p.y}`).join(' L ')}`
      : ''

    return { width, height, padding, innerWidth, innerHeight, maxBudget, points, areaPath, linePath }
  }, [trendHistory])

  const handleBudgetLimitChange = useCallback(() => {
    const value = parseFloat(budgetLimitInput)
    if (!isNaN(value) && value > 0) {
      setBudgetLimit(value * 10000)
    } else {
      setBudgetLimit(null)
    }
  }, [budgetLimitInput])

  const toggleShotExpand = useCallback((shotId: string) => {
    setExpandedShotId((prev) => (prev === shotId ? null : shotId))
  }, [])

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'low':
        return '#10b981'
      case 'medium':
        return '#f59e0b'
      case 'high':
        return '#ef4444'
      default:
        return '#6b7280'
    }
  }

  const getImpactLabel = (impact: string) => {
    switch (impact) {
      case 'low':
        return '低影响'
      case 'medium':
        return '中影响'
      case 'high':
        return '高影响'
      default:
        return impact
    }
  }

  const describePath = (startAngle: number, endAngle: number, radius: number) => {
    const startRad = ((startAngle - 90) * Math.PI) / 180
    const endRad = ((endAngle - 90) * Math.PI) / 180

    const x1 = 100 + radius * Math.cos(startRad)
    const y1 = 100 + radius * Math.sin(startRad)
    const x2 = 100 + radius * Math.cos(endRad)
    const y2 = 100 + radius * Math.sin(endRad)

    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0

    return `M 100 100 L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`
  }

  if (shots.length === 0) {
    return (
      <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6 text-center">
        <div className="text-4xl mb-3">💰</div>
        <p className="text-gray-400 text-sm">生成分镜后显示预算估算</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-4">
          <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
            <span>💰</span>
            场景预算系统
            {isOverBudget && (
              <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full border border-red-500/30">
                ⚠️ 超支 {formatCurrency(overBudgetAmount)}
              </span>
            )}
          </h3>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
              <span className="text-gray-400 text-xs">预算上限</span>
              <input
                type="number"
                value={budgetLimitInput}
                onChange={(e) => setBudgetLimitInput(e.target.value)}
                onBlur={handleBudgetLimitChange}
                onKeyDown={(e) => e.key === 'Enter' && handleBudgetLimitChange()}
                className="w-20 bg-transparent border-none text-film-gold text-sm font-bold focus:outline-none text-right"
                placeholder="万"
              />
              <span className="text-gray-400 text-xs">万元</span>
            </div>
            <button
              onClick={() => setShowSuggestions(!showSuggestions)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                showSuggestions
                  ? 'bg-film-gold/20 text-film-gold border border-film-gold/30'
                  : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'
              }`}
            >
              <span>💡</span>
              优化建议 {suggestions.length > 0 && `(${suggestions.length})`}
            </button>
            {onShowComparison && (
              <button
                onClick={onShowComparison}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 hover:text-white transition-all flex items-center gap-1.5"
              >
                <span>📊</span>
                方案对比
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <div className="text-gray-400 text-xs mb-1">总预算估算</div>
            <div className={`text-2xl font-bold ${isOverBudget ? 'text-red-400' : 'text-film-gold'}`}>
              {formatCurrency(totalBudget)}
            </div>
            {budgetLimit && (
              <div className="mt-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">上限使用率</span>
                  <span className={isOverBudget ? 'text-red-400' : 'text-gray-300'}>
                    {Math.round((totalBudget / budgetLimit) * 100)}%
                  </span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${isOverBudget ? 'bg-red-500' : 'bg-film-gold'}`}
                    style={{ width: `${Math.min(100, (totalBudget / budgetLimit) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <div className="text-gray-400 text-xs mb-1">镜头数量</div>
            <div className="text-2xl font-bold text-white">{shots.length} 个</div>
            <div className="text-xs text-gray-500 mt-2">
              平均 {formatCurrency(Math.round(totalBudget / shots.length))} / 镜头
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <div className="text-gray-400 text-xs mb-1">最高成本镜头</div>
            <div className="text-xl font-bold text-white">
              {formatCurrency(Math.max(...shotBudgets.map((s) => s.total)))}
            </div>
            <div className="text-xs text-gray-500 mt-2">
              #{(shotBudgets.find((s) => s.total === Math.max(...shotBudgets.map((sb) => sb.total)))?.shotIndex ?? 0) + 1}
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <div className="text-gray-400 text-xs mb-1">预估节省潜力</div>
            <div className="text-xl font-bold text-green-400">
              {suggestions.length > 0
                ? formatCurrency(suggestions.reduce((sum, s) => sum + s.savings, 0))
                : '-'}
            </div>
            <div className="text-xs text-gray-500 mt-2">
              {suggestions.length} 条优化建议
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
              <span>📊</span>
              成本构成
            </h4>
            <div className="flex items-center gap-6">
              <svg viewBox="0 0 200 200" className="w-40 h-40 flex-shrink-0">
                {pieChartData.map((slice) => (
                  <path
                    key={slice.type}
                    d={describePath(slice.startAngle, slice.endAngle, 80)}
                    fill={slice.color}
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="1"
                    className="transition-all hover:opacity-80"
                    style={{ transformOrigin: '100px 100px', transform: 'scale(1)' }}
                  />
                ))}
                <circle cx="100" cy="100" r="45" fill="rgba(15, 23, 42, 0.8)" />
                <text x="100" y="95" textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">
                  总成本
                </text>
                <text x="100" y="112" textAnchor="middle" fill="#f59e0b" fontSize="12" fontWeight="bold">
                  {formatCurrency(totalBudget)}
                </text>
              </svg>
              <div className="flex-1 space-y-2">
                {pieChartData.map((slice) => (
                  <div key={slice.type} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="text-gray-300">{slice.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-white font-medium">{formatCurrency(slice.value)}</span>
                      <span className="text-gray-500 w-12 text-right">{slice.percentage.toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
              <span>📈</span>
              预算累计趋势
            </h4>
            {trendChartData && (
              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${trendChartData.width} ${trendChartData.height}`}
                  className="w-full min-w-[400px]"
                  style={{ height: trendChartData.height }}
                >
                  <defs>
                    <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>

                  {[0, 25, 50, 75, 100].map((val) => {
                    const yRatio = val / 100
                    const y = trendChartData.padding.top + trendChartData.innerHeight * (1 - yRatio)
                    const budgetValue = (trendChartData.maxBudget * val) / 100
                    return (
                      <g key={val}>
                        <line
                          x1={trendChartData.padding.left}
                          y1={y}
                          x2={trendChartData.width - trendChartData.padding.right}
                          y2={y}
                          stroke="rgba(255,255,255,0.06)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={trendChartData.padding.left - 10}
                          y={y + 4}
                          fill="rgba(255,255,255,0.3)"
                          fontSize="9"
                          textAnchor="end"
                        >
                          {formatCurrency(budgetValue)}
                        </text>
                      </g>
                    )
                  })}

                  {trendChartData.points.map((p) => (
                    <rect
                      key={`bar-${p.shotIndex}`}
                      x={p.x - 4}
                      y={p.barY}
                      width="8"
                      height={p.barHeight}
                      fill="rgba(99, 102, 241, 0.3)"
                      rx="2"
                    />
                  ))}

                  {trendChartData.areaPath && (
                    <path d={trendChartData.areaPath} fill="url(#trendAreaGradient)" />
                  )}

                  {trendChartData.linePath && (
                    <path
                      d={trendChartData.linePath}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {trendChartData.points.map((p, i) => {
                    const isActive = activeShotId === shots[i]?.id
                    return (
                      <g key={p.shotIndex}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isActive ? 8 : 5}
                          fill="#f59e0b"
                          stroke="white"
                          strokeWidth={isActive ? 2 : 1}
                        />
                        {i % Math.ceil(trendChartData.points.length / 6) === 0 && (
                          <text
                            x={p.x}
                            y={trendChartData.padding.top + trendChartData.innerHeight + 20}
                            fill="rgba(255,255,255,0.3)"
                            fontSize="9"
                            textAnchor="middle"
                          >
                            #{p.shotIndex + 1}
                          </text>
                        )}
                      </g>
                    )
                  })}

                  <text
                    x={trendChartData.width - trendChartData.padding.right}
                    y={trendChartData.height - 10}
                    fill="rgba(255,255,255,0.4)"
                    fontSize="9"
                    textAnchor="end"
                  >
                    镜头序号
                  </text>
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5">
          <h4 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
            <span>💡</span>
            低成本替代建议
            {isOverBudget && (
              <span className="text-xs text-gray-400 ml-2">
                可节省 {formatCurrency(suggestions.reduce((sum, s) => sum + s.savings, 0))}
              </span>
            )}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestions.map((suggestion) => (
              <div
                key={suggestion.id}
                className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-film-gold/30 transition-all cursor-pointer group"
                onClick={() => suggestion.shotIds[0] && onShotClick?.(suggestion.shotIds[0])}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: getCostCategoryColor(suggestion.type) }}
                    />
                    <span className="text-xs text-gray-400">{getCostCategoryLabel(suggestion.type)}优化</span>
                  </div>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: `${getImpactColor(suggestion.impact)}20`,
                      color: getImpactColor(suggestion.impact),
                    }}
                  >
                    {getImpactLabel(suggestion.impact)}
                  </span>
                </div>
                <div className="text-white text-sm mb-2">{suggestion.description}</div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-gray-500 line-through">{formatCurrency(suggestion.currentCost)}</span>
                    <span className="text-gray-400">→</span>
                    <span className="text-green-400 font-medium">{formatCurrency(suggestion.suggestedCost)}</span>
                  </div>
                  <span className="text-film-gold font-medium group-hover:underline">
                    节省 {formatCurrency(suggestion.savings)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-1">
                  <span className="text-gray-500 text-xs">涉及镜头:</span>
                  {suggestion.shotIds.map((id) => {
                    const shotBudget = shotBudgets.find((sb) => sb.shotId === id)
                    return (
                      <span
                        key={id}
                        className="text-xs bg-white/10 px-1.5 py-0.5 rounded text-gray-400"
                      >
                        #{(shotBudget?.shotIndex ?? 0) + 1}
                      </span>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5">
        <h4 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
          <span>🎬</span>
          各镜头预算明细
        </h4>
        <div className="space-y-2">
          {shotBudgets.map((shotBudget) => {
            const shot = shots.find((s) => s.id === shotBudget.shotId)
            const isExpanded = expandedShotId === shotBudget.shotId
            const isActive = activeShotId === shotBudget.shotId
            const percentageOfTotal = totalBudget > 0 ? (shotBudget.total / totalBudget) * 100 : 0

            return (
              <div
                key={shotBudget.shotId}
                className={`rounded-xl border transition-all ${
                  isActive
                    ? 'border-film-gold/50 bg-film-gold/5'
                    : isExpanded
                    ? 'border-white/20 bg-white/5'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                }`}
              >
                <div
                  className="p-4 cursor-pointer"
                  onClick={() => toggleShotExpand(shotBudget.shotId)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-7 h-7 rounded-full bg-film-gold/20 text-film-gold font-bold text-xs">
                        {String(shotBudget.shotIndex + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <div className="text-white text-sm line-clamp-1">{shot?.content}</div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                          <span>{SCENE_SCALE_CONFIG[shotBudget.factors.sceneScale].label}</span>
                          <span>·</span>
                          <span>{LIGHTING_DEMAND_CONFIG[shotBudget.factors.lightingDemand].label}</span>
                          <span>·</span>
                          <span>{shotBudget.factors.actorCount}人</span>
                          <span>·</span>
                          <span>{VFX_DEMAND_CONFIG[shotBudget.factors.vfxDemand].label}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-film-gold font-bold">{formatCurrency(shotBudget.total)}</div>
                        <div className="text-xs text-gray-500">{percentageOfTotal.toFixed(1)}%</div>
                      </div>
                      <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-film-gold to-orange-400 rounded-full transition-all"
                          style={{ width: `${percentageOfTotal}%` }}
                        />
                      </div>
                      <span className="text-gray-500 transition-transform" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                        ▼
                      </span>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 border-t border-white/5">
                    <div className="pt-4">
                      <h5 className="text-xs text-gray-400 mb-3">成本明细构成</h5>
                      <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
                        {(Object.entries(shotBudget.breakdown) as [keyof typeof shotBudget.breakdown, number][]).map(([key, value]) => {
                          const category = key.replace('Cost', '')
                          return (
                            <div key={key} className="bg-white/5 rounded-lg p-2 text-center">
                              <div
                                className="w-full h-1 rounded-full mb-1"
                                style={{ backgroundColor: getCostCategoryColor(category) }}
                              />
                              <div className="text-gray-400 text-xs">{getCostCategoryLabel(category)}</div>
                              <div className="text-white text-xs font-medium mt-1">{formatCurrency(value)}</div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-white/5">
                      <h5 className="text-xs text-gray-400 mb-3">预算影响因素</h5>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="text-gray-400 text-xs mb-1">演员数量</div>
                          <div className="text-white font-bold">{shotBudget.factors.actorCount} 人</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="text-gray-400 text-xs mb-1">场景规模</div>
                          <div className="text-white font-bold">{SCENE_SCALE_CONFIG[shotBudget.factors.sceneScale].label}</div>
                          <div className="text-xs text-gray-500 mt-0.5">x{SCENE_SCALE_CONFIG[shotBudget.factors.sceneScale].multiplier}</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="text-gray-400 text-xs mb-1">灯光需求</div>
                          <div className="text-white font-bold">{LIGHTING_DEMAND_CONFIG[shotBudget.factors.lightingDemand].label}</div>
                          <div className="text-xs text-gray-500 mt-0.5">x{LIGHTING_DEMAND_CONFIG[shotBudget.factors.lightingDemand].multiplier}</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="text-gray-400 text-xs mb-1">服装复杂度</div>
                          <div className="text-white font-bold">{COSTUME_COMPLEXITY_CONFIG[shotBudget.factors.costumeComplexity].label}</div>
                          <div className="text-xs text-gray-500 mt-0.5">x{COSTUME_COMPLEXITY_CONFIG[shotBudget.factors.costumeComplexity].multiplier}</div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-3">
                          <div className="text-gray-400 text-xs mb-1">特效需求</div>
                          <div className="text-white font-bold">{VFX_DEMAND_CONFIG[shotBudget.factors.vfxDemand].label}</div>
                          <div className="text-xs text-gray-500 mt-0.5">x{VFX_DEMAND_CONFIG[shotBudget.factors.vfxDemand].multiplier}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
