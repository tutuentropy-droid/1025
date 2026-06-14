import { useState, useMemo, useCallback } from 'react'
import type { Storyboard, BudgetComparisonState, BudgetComparisonItem } from '@/types'
import { estimateBudget, formatCurrency, getCostCategoryLabel, getCostCategoryColor } from '@/services/budgetEstimator'

interface BudgetComparisonViewProps {
  currentStoryboard: Storyboard
  onClose: () => void
  onSelectStoryboard?: (storyboard: Storyboard) => void
}

export function BudgetComparisonView({ currentStoryboard, onClose, onSelectStoryboard }: BudgetComparisonViewProps) {
  const [comparisonState, setComparisonState] = useState<BudgetComparisonState>(() => {
    const currentBudget = estimateBudget(currentStoryboard.shots, null, [])
    return {
      items: [
        {
          id: 'current',
          name: '当前方案',
          storyboard: currentStoryboard,
          budgetState: currentBudget,
          createdAt: Date.now(),
        },
      ],
      activeItemIds: ['current'],
    }
  })

  const [newPlanName, setNewPlanName] = useState('')

  const addCurrentAsNewPlan = useCallback(() => {
    if (!newPlanName.trim()) return

    const budget = estimateBudget(currentStoryboard.shots, null, [])
    const newItem: BudgetComparisonItem = {
      id: `plan-${Date.now()}`,
      name: newPlanName.trim(),
      storyboard: JSON.parse(JSON.stringify(currentStoryboard)),
      budgetState: budget,
      createdAt: Date.now(),
    }

    setComparisonState((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
      activeItemIds: [...prev.activeItemIds, newItem.id],
    }))
    setNewPlanName('')
  }, [currentStoryboard, newPlanName])

  const removePlan = useCallback((planId: string) => {
    if (planId === 'current') return
    setComparisonState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== planId),
      activeItemIds: prev.activeItemIds.filter((id) => id !== planId),
    }))
  }, [])

  const togglePlanActive = useCallback((planId: string) => {
    setComparisonState((prev) => {
      const isActive = prev.activeItemIds.includes(planId)
      if (isActive && prev.activeItemIds.length <= 1) return prev
      return {
        ...prev,
        activeItemIds: isActive
          ? prev.activeItemIds.filter((id) => id !== planId)
          : [...prev.activeItemIds, planId],
      }
    })
  }, [])

  const activePlans = useMemo(
    () => comparisonState.items.filter((i) => comparisonState.activeItemIds.includes(i.id)),
    [comparisonState],
  )

  const comparisonChartData = useMemo(() => {
    if (activePlans.length === 0) return null

    const width = 900
    const height = 320
    const padding = { top: 50, right: 30, bottom: 60, left: 70 }
    const innerWidth = width - padding.left - padding.right
    const innerHeight = height - padding.top - padding.bottom

    const allTotals = activePlans.map((p) => p.budgetState.totalBudget)
    const maxBudget = Math.max(...allTotals) * 1.2

    const barWidth = innerWidth / activePlans.length
    const barPadding = barWidth * 0.2
    const actualBarWidth = barWidth - barPadding * 2

    const categories = ['actor', 'location', 'lighting', 'costume', 'vfx', 'crew', 'equipment']

    const categoryTotals = activePlans.map((plan) => {
      return plan.budgetState.shotBudgets.reduce(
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
    })

    const planColors = [
      '#f59e0b',
      '#8b5cf6',
      '#10b981',
      '#ec4899',
      '#3b82f6',
      '#f97316',
    ]

    return {
      width,
      height,
      padding,
      innerWidth,
      innerHeight,
      maxBudget,
      barWidth,
      barPadding,
      actualBarWidth,
      categories,
      categoryTotals,
      planColors,
    }
  }, [activePlans])

  const getPlanColor = (index: number) => {
    const colors = ['#f59e0b', '#8b5cf6', '#10b981', '#ec4899', '#3b82f6', '#f97316']
    return colors[index % colors.length]
  }

  const minBudget = Math.min(...activePlans.map((p) => p.budgetState.totalBudget))
  const maxBudget = Math.max(...activePlans.map((p) => p.budgetState.totalBudget))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-film-indigo border border-white/20 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h2 className="text-lg font-serif font-medium text-white flex items-center gap-2">
            <span>📊</span>
            预算方案对比
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 mb-5">
            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="text"
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                placeholder="输入新方案名称..."
                className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white text-sm placeholder:text-gray-500 focus:outline-none focus:border-film-gold/50"
                onKeyDown={(e) => e.key === 'Enter' && addCurrentAsNewPlan()}
              />
              <button
                onClick={addCurrentAsNewPlan}
                disabled={!newPlanName.trim()}
                className="px-4 py-2 bg-film-gold text-film-indigo rounded-lg text-sm font-medium hover:bg-film-gold/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <span>+</span>
                保存当前方案为对比项
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mb-5">
            {comparisonState.items.map((item, index) => (
              <div
                key={item.id}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all cursor-pointer ${
                  comparisonState.activeItemIds.includes(item.id)
                    ? 'bg-white/10 border-white/30'
                    : 'bg-white/[0.02] border-white/10 opacity-60'
                }`}
                onClick={() => togglePlanActive(item.id)}
              >
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: getPlanColor(index) }}
                />
                <span className="text-white text-sm">{item.name}</span>
                <span className="text-gray-400 text-xs">
                  ({formatCurrency(item.budgetState.totalBudget)})
                </span>
                {item.id !== 'current' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removePlan(item.id)
                    }}
                    className="ml-1 w-5 h-5 flex items-center justify-center rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {activePlans.length >= 1 && comparisonChartData && (
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5 mb-5">
              <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
                <span>📊</span>
                成本构成对比
              </h3>
              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${comparisonChartData.width} ${comparisonChartData.height}`}
                  className="w-full min-w-[600px]"
                  style={{ height: comparisonChartData.height }}
                >
                  {[0, 25, 50, 75, 100].map((val) => {
                    const yRatio = val / 100
                    const y = comparisonChartData.padding.top + comparisonChartData.innerHeight * (1 - yRatio)
                    const budgetValue = (comparisonChartData.maxBudget * val) / 100
                    return (
                      <g key={val}>
                        <line
                          x1={comparisonChartData.padding.left}
                          y1={y}
                          x2={comparisonChartData.width - comparisonChartData.padding.right}
                          y2={y}
                          stroke="rgba(255,255,255,0.06)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={comparisonChartData.padding.left - 10}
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

                  {activePlans.map((plan, planIndex) => {
                    const baseX = comparisonChartData.padding.left + planIndex * comparisonChartData.barWidth + comparisonChartData.barPadding

                    const totals = comparisonChartData.categoryTotals[planIndex]
                    let cumulativeY = comparisonChartData.padding.top + comparisonChartData.innerHeight

                    return (
                      <g key={plan.id}>
                        {comparisonChartData.categories.map((category, catIndex) => {
                          const value = totals[category as keyof typeof totals]
                          const height = (value / comparisonChartData.maxBudget) * comparisonChartData.innerHeight
                          const y = cumulativeY - height
                          cumulativeY = y

                          return (
                            <rect
                              key={`${plan.id}-${category}`}
                              x={baseX + (catIndex * comparisonChartData.actualBarWidth) / comparisonChartData.categories.length}
                              y={y}
                              width={comparisonChartData.actualBarWidth / comparisonChartData.categories.length - 2}
                              height={height}
                              fill={getCostCategoryColor(category)}
                              fillOpacity={0.8}
                              rx="2"
                            />
                          )
                        })}

                        <text
                          x={baseX + comparisonChartData.actualBarWidth / 2}
                          y={comparisonChartData.padding.top + comparisonChartData.innerHeight + 20}
                          fill={getPlanColor(planIndex)}
                          fontSize="11"
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {plan.name}
                        </text>
                        <text
                          x={baseX + comparisonChartData.actualBarWidth / 2}
                          y={comparisonChartData.padding.top + comparisonChartData.innerHeight + 35}
                          fill="rgba(255,255,255,0.5)"
                          fontSize="9"
                          textAnchor="middle"
                        >
                          {formatCurrency(plan.budgetState.totalBudget)}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>

              <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-white/5">
                {comparisonChartData.categories.map((category) => (
                  <div key={category} className="flex items-center gap-1.5 text-xs">
                    <span
                      className="w-3 h-3 rounded-sm"
                      style={{ backgroundColor: getCostCategoryColor(category) }}
                    />
                    <span className="text-gray-400">{getCostCategoryLabel(category)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePlans.length >= 2 && (
            <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5 mb-5">
              <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
                <span>📈</span>
                累计预算趋势对比
              </h3>
              <div className="overflow-x-auto">
                <svg viewBox="0 0 900 280" className="w-full min-w-[600px]" style={{ height: 280 }}>
                  <defs>
                    {activePlans.map((_, i) => (
                      <linearGradient key={i} id={`trend-gradient-${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={getPlanColor(i)} stopOpacity="0.3" />
                        <stop offset="100%" stopColor={getPlanColor(i)} stopOpacity="0" />
                      </linearGradient>
                    ))}
                  </defs>

                  {[0, 25, 50, 75, 100].map((val) => {
                    const y = 40 + 200 * (1 - val / 100)
                    const budgetValue = (maxBudget * val) / 100
                    return (
                      <g key={val}>
                        <line x1="60" y1={y} x2="870" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
                        <text x="55" y={y + 4} fill="rgba(255,255,255,0.3)" fontSize="9" textAnchor="end">
                          {formatCurrency(budgetValue)}
                        </text>
                      </g>
                    )
                  })}

                  {activePlans.map((plan, planIndex) => {
                    const trendPoints = plan.budgetState.shotBudgets
                    let cumulative = 0
                    const points = trendPoints.map((sb, i) => {
                      cumulative += sb.total
                      const xRatio = trendPoints.length <= 1 ? 0.5 : i / (trendPoints.length - 1)
                      const x = 60 + xRatio * 810
                      const yRatio = maxBudget === 0 ? 0.5 : cumulative / maxBudget
                      const y = 40 + 200 * (1 - yRatio)
                      return { x, y, cumulative }
                    })

                    const areaPath = points.length >= 2
                      ? `M ${points[0].x} 240 L ${points.map((p) => `${p.x} ${p.y}`).join(' L ')} L ${points[points.length - 1].x} 240 Z`
                      : ''

                    const linePath = points.length >= 2
                      ? `M ${points.map((p) => `${p.x} ${p.y}`).join(' L ')}`
                      : ''

                    return (
                      <g key={plan.id}>
                        {areaPath && <path d={areaPath} fill={`url(#trend-gradient-${planIndex})`} />}
                        {linePath && (
                          <path
                            d={linePath}
                            fill="none"
                            stroke={getPlanColor(planIndex)}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {points.map((p, i) => (
                          <circle
                            key={i}
                            cx={p.x}
                            cy={p.y}
                            r="4"
                            fill={getPlanColor(planIndex)}
                            stroke="white"
                            strokeWidth="1"
                            opacity={i % Math.ceil(points.length / 8) === 0 ? 1 : 0}
                          />
                        ))}
                      </g>
                    )
                  })}

                  <text x="870" y="265" fill="rgba(255,255,255,0.4)" fontSize="9" textAnchor="end">
                    镜头序号
                  </text>
                </svg>
              </div>

              <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-white/5">
                {activePlans.map((plan, i) => (
                  <div key={plan.id} className="flex items-center gap-1.5 text-xs">
                    <span className="w-3 h-1 rounded-full" style={{ backgroundColor: getPlanColor(i) }} />
                    <span className="text-gray-400">{plan.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5">
            <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2">
              <span>📋</span>
              详细指标对比
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs">指标</th>
                    {activePlans.map((plan, i) => (
                      <th
                        key={plan.id}
                        className="text-right py-3 px-4 font-medium text-xs"
                        style={{ color: getPlanColor(i) }}
                      >
                        {plan.name}
                      </th>
                    ))}
                    {activePlans.length >= 2 && (
                      <th className="text-right py-3 px-4 text-gray-400 font-medium text-xs">差异</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-white/5">
                    <td className="py-3 px-4 text-gray-400">总预算</td>
                    {activePlans.map((plan, i) => (
                      <td
                        key={plan.id}
                        className="text-right py-3 px-4 font-bold"
                        style={{ color: getPlanColor(i) }}
                      >
                        {formatCurrency(plan.budgetState.totalBudget)}
                      </td>
                    ))}
                    {activePlans.length >= 2 && (
                      <td className="text-right py-3 px-4">
                        <span className={maxBudget > minBudget ? 'text-red-400' : 'text-gray-400'}>
                          {maxBudget > minBudget ? `+${formatCurrency(maxBudget - minBudget)}` : '-'}
                        </span>
                      </td>
                    )}
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-3 px-4 text-gray-400">镜头数量</td>
                    {activePlans.map((plan) => (
                      <td key={plan.id} className="text-right py-3 px-4 text-white">
                        {plan.storyboard.shots.length} 个
                      </td>
                    ))}
                    {activePlans.length >= 2 && (
                      <td className="text-right py-3 px-4 text-gray-500">-</td>
                    )}
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-3 px-4 text-gray-400">平均单镜头成本</td>
                    {activePlans.map((plan) => (
                      <td key={plan.id} className="text-right py-3 px-4 text-white">
                        {formatCurrency(Math.round(plan.budgetState.totalBudget / plan.storyboard.shots.length))}
                      </td>
                    ))}
                    {activePlans.length >= 2 && (
                      <td className="text-right py-3 px-4 text-gray-500">-</td>
                    )}
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-3 px-4 text-gray-400">最高成本镜头</td>
                    {activePlans.map((plan) => (
                      <td key={plan.id} className="text-right py-3 px-4 text-white">
                        {formatCurrency(Math.max(...plan.budgetState.shotBudgets.map((s) => s.total)))}
                      </td>
                    ))}
                    {activePlans.length >= 2 && (
                      <td className="text-right py-3 px-4 text-gray-500">-</td>
                    )}
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-3 px-4 text-gray-400">最低成本镜头</td>
                    {activePlans.map((plan) => (
                      <td key={plan.id} className="text-right py-3 px-4 text-white">
                        {formatCurrency(Math.min(...plan.budgetState.shotBudgets.map((s) => s.total)))}
                      </td>
                    ))}
                    {activePlans.length >= 2 && (
                      <td className="text-right py-3 px-4 text-gray-500">-</td>
                    )}
                  </tr>
                  <tr className="border-b border-white/5">
                    <td className="py-3 px-4 text-gray-400">导演风格</td>
                    {activePlans.map((plan) => (
                      <td key={plan.id} className="text-right py-3 px-4 text-white">
                        {plan.storyboard.directorStyle === 'none' ? '无' : plan.storyboard.directorStyle}
                      </td>
                    ))}
                    {activePlans.length >= 2 && (
                      <td className="text-right py-3 px-4 text-gray-500">-</td>
                    )}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-4 border-t border-white/5">
              <h4 className="text-xs text-gray-400 mb-3">各类别成本明细</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="text-left py-2 px-4 text-gray-400 font-medium text-xs">类别</th>
                      {activePlans.map((plan, i) => (
                        <th
                          key={plan.id}
                          className="text-right py-2 px-4 font-medium text-xs"
                          style={{ color: getPlanColor(i) }}
                        >
                          {plan.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {['actor', 'location', 'lighting', 'costume', 'vfx', 'crew', 'equipment'].map((category) => {
                      return (
                        <tr key={category} className="border-b border-white/5">
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: getCostCategoryColor(category) }}
                              />
                              <span className="text-gray-300 text-xs">{getCostCategoryLabel(category)}</span>
                            </div>
                          </td>
                          {activePlans.map((plan) => {
                            const total = plan.budgetState.shotBudgets.reduce(
                              (sum, sb) => sum + sb.breakdown[`${category}Cost` as keyof typeof sb.breakdown],
                              0,
                            )
                            const percentage = plan.budgetState.totalBudget > 0
                              ? (total / plan.budgetState.totalBudget) * 100
                              : 0
                            return (
                              <td key={plan.id} className="text-right py-2 px-4">
                                <div className="text-white text-xs font-medium">{formatCurrency(total)}</div>
                                <div className="text-gray-500 text-[10px]">{percentage.toFixed(1)}%</div>
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {activePlans.length >= 2 && (
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={onClose}
                className="px-5 py-2 bg-white/5 text-gray-300 rounded-lg text-sm font-medium border border-white/10 hover:bg-white/10 transition-all"
              >
                关闭
              </button>
              {onSelectStoryboard && (
                <div className="flex items-center gap-2">
                  <select
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                    onChange={(e) => {
                      const item = comparisonState.items.find((i) => i.id === e.target.value)
                      if (item) {
                        onSelectStoryboard(item.storyboard)
                        onClose()
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="" disabled>
                      选择应用方案...
                    </option>
                    {comparisonState.items.filter((i) => i.id !== 'current').map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
