import type {
  Shot,
  ShotBudget,
  ShotBudgetFactors,
  SceneScaleType,
  LightingDemandType,
  CostumeComplexityType,
  VFXDemandType,
  BudgetState,
  BudgetTrendPoint,
  BudgetSuggestion,
} from '@/types'
import {
  SCENE_SCALE_CONFIG,
  LIGHTING_DEMAND_CONFIG,
  COSTUME_COMPLEXITY_CONFIG,
  VFX_DEMAND_CONFIG,
  SHOT_SIZE_COST_IMPACT,
  CAMERA_MOVE_COST_IMPACT,
  BASE_COSTS,
  SCENE_KEYWORDS,
  LIGHTING_KEYWORDS,
  COSTUME_KEYWORDS,
  VFX_KEYWORDS,
  ACTOR_KEYWORDS,
  BUDGET_SUGGESTION_TEMPLATES,
} from '@/data/budgetConfig'

function analyzeSceneScale(content: string): SceneScaleType {
  const scores: Record<SceneScaleType, number> = { small: 0, medium: 0, large: 0, epic: 0 }

  for (const [scale, keywords] of Object.entries(SCENE_KEYWORDS)) {
    const scaleType = scale as SceneScaleType
    scores[scaleType] = keywords.filter((kw) => content.includes(kw)).length
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const topScore = sorted[0][1]

  if (topScore === 0) {
    const length = content.length
    if (length < 20) return 'small'
    if (length < 50) return 'medium'
    if (length < 100) return 'large'
    return 'medium'
  }

  return sorted[0][0] as SceneScaleType
}

function analyzeLightingDemand(content: string): LightingDemandType {
  const scores: Record<LightingDemandType, number> = { basic: 0, standard: 0, professional: 0, cinematic: 0 }

  for (const [demand, keywords] of Object.entries(LIGHTING_KEYWORDS)) {
    const demandType = demand as LightingDemandType
    scores[demandType] = keywords.filter((kw) => content.includes(kw)).length
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const topScore = sorted[0][1]

  if (topScore === 0) return 'standard'

  return sorted[0][0] as LightingDemandType
}

function analyzeCostumeComplexity(content: string): CostumeComplexityType {
  const scores: Record<CostumeComplexityType, number> = { simple: 0, moderate: 0, complex: 0, elaborate: 0 }

  for (const [complexity, keywords] of Object.entries(COSTUME_KEYWORDS)) {
    const complexityType = complexity as CostumeComplexityType
    scores[complexityType] = keywords.filter((kw) => content.includes(kw)).length
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const topScore = sorted[0][1]

  if (topScore === 0) return 'simple'

  return sorted[0][0] as CostumeComplexityType
}

function analyzeVFXDemand(content: string): VFXDemandType {
  const scores: Record<VFXDemandType, number> = { none: 0, minimal: 0, moderate: 0, heavy: 0 }

  for (const [demand, keywords] of Object.entries(VFX_KEYWORDS)) {
    const demandType = demand as VFXDemandType
    scores[demandType] = keywords.filter((kw) => content.includes(kw)).length
  }

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1])
  const topScore = sorted[0][1]

  if (topScore === 0) return 'none'

  return sorted[0][0] as VFXDemandType
}

function analyzeActorCount(content: string): number {
  const actorHits = ACTOR_KEYWORDS.filter((kw) => content.includes(kw)).length
  const uniqueNames = content.match(/[A-Z][a-z]+[\s][A-Z][a-z]+/g)?.length || 0
  const mentions = (content.match(/他|她|他们|她们|人们|人群/g) || []).length

  let count = 1 + Math.floor(actorHits / 3) + Math.floor(uniqueNames / 2) + Math.floor(mentions / 2)
  count = Math.min(Math.max(count, 1), 15)

  return count
}

export function analyzeShotBudgetFactors(content: string): ShotBudgetFactors {
  return {
    actorCount: analyzeActorCount(content),
    sceneScale: analyzeSceneScale(content),
    lightingDemand: analyzeLightingDemand(content),
    costumeComplexity: analyzeCostumeComplexity(content),
    vfxDemand: analyzeVFXDemand(content),
  }
}

export function calculateShotBudget(shot: Shot, factors: ShotBudgetFactors): ShotBudget {
  const shotSizeMultiplier = SHOT_SIZE_COST_IMPACT[shot.shotSize] || 1.0
  const cameraMoveMultiplier = CAMERA_MOVE_COST_IMPACT[shot.cameraMove] || 1.0
  const durationFactor = Math.max(1, shot.duration / 5)

  const sceneMultiplier = SCENE_SCALE_CONFIG[factors.sceneScale].multiplier
  const lightingMultiplier = LIGHTING_DEMAND_CONFIG[factors.lightingDemand].multiplier
  const costumeMultiplier = COSTUME_COMPLEXITY_CONFIG[factors.costumeComplexity].multiplier
  const vfxMultiplier = VFX_DEMAND_CONFIG[factors.vfxDemand].multiplier

  const technicalMultiplier = shotSizeMultiplier * cameraMoveMultiplier * durationFactor

  const actorCost = Math.round(BASE_COSTS.actorPerPerson * factors.actorCount * technicalMultiplier)
  const locationCost = Math.round(BASE_COSTS.locationBase * sceneMultiplier * technicalMultiplier)
  const lightingCost = Math.round(BASE_COSTS.lightingBase * lightingMultiplier * technicalMultiplier)
  const costumeCost = Math.round(BASE_COSTS.costumeBase * costumeMultiplier * factors.actorCount * 0.5)
  const vfxCost = Math.round(BASE_COSTS.vfxBase * vfxMultiplier * durationFactor)
  const crewCost = Math.round(BASE_COSTS.crewBase * sceneMultiplier * 0.8)
  const equipmentCost = Math.round(BASE_COSTS.equipmentBase * technicalMultiplier * sceneMultiplier * 0.5)

  const total = actorCost + locationCost + lightingCost + costumeCost + vfxCost + crewCost + equipmentCost

  return {
    shotId: shot.id,
    shotIndex: shot.index,
    factors,
    breakdown: {
      actorCost,
      locationCost,
      lightingCost,
      costumeCost,
      vfxCost,
      crewCost,
      equipmentCost,
    },
    total,
  }
}

export function generateBudgetSuggestions(
  shotBudgets: ShotBudget[],
  totalBudget: number,
  budgetLimit: number | null,
): BudgetSuggestion[] {
  const suggestions: BudgetSuggestion[] = []

  if (shotBudgets.length === 0) {
    return suggestions
  }

  const deficit = budgetLimit && totalBudget > budgetLimit ? totalBudget - budgetLimit : totalBudget * 0.05
  const minSavingThreshold = Math.max(deficit * 0.05, 1000)

  const categoryTotals = shotBudgets.reduce(
    (acc, sb) => {
      acc.actor += sb.breakdown.actorCost
      acc.location += sb.breakdown.locationCost
      acc.lighting += sb.breakdown.lightingCost
      acc.costume += sb.breakdown.costumeCost
      acc.vfx += sb.breakdown.vfxCost
      acc.crew += sb.breakdown.crewCost
      return acc
    },
    { actor: 0, location: 0, lighting: 0, costume: 0, vfx: 0, crew: 0 },
  )

  const categories = Object.entries(categoryTotals)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]) as Array<[keyof typeof categoryTotals, number]>

  for (const [category, currentCost] of categories) {
    const templates = BUDGET_SUGGESTION_TEMPLATES[category]
    if (!templates) continue

    const highCostShots = shotBudgets
      .filter((sb) => {
        const cost = sb.breakdown[`${category}Cost` as keyof typeof sb.breakdown]
        return cost > 0
      })
      .sort((a, b) => {
        const aCost = a.breakdown[`${category}Cost` as keyof typeof a.breakdown]
        const bCost = b.breakdown[`${category}Cost` as keyof typeof b.breakdown]
        return bCost - aCost
      })
      .slice(0, 3)

    if (highCostShots.length === 0) continue

    for (const template of templates) {
      const suggestedCost = Math.round(currentCost * (1 - template.savingPercent))
      const savings = currentCost - suggestedCost

      if (savings > minSavingThreshold) {
        suggestions.push({
          id: `${category}-${template.pattern}-${Date.now()}-${suggestions.length}`,
          type: category,
          description: template.pattern,
          currentCost,
          suggestedCost,
          savings,
          impact: template.impact,
          shotIds: highCostShots.map((s) => s.shotId),
        })
      }
    }
  }

  return suggestions.sort((a, b) => b.savings - a.savings).slice(0, 8)
}

export function estimateBudget(
  shots: Shot[],
  budgetLimit: number | null = null,
  previousTrend: BudgetTrendPoint[] = [],
): BudgetState {
  const shotBudgets = shots.map((shot) => {
    const factors = analyzeShotBudgetFactors(shot.content)
    return calculateShotBudget(shot, factors)
  })

  const totalBudget = shotBudgets.reduce((sum, sb) => sum + sb.total, 0)

  const cumulativeTrend: BudgetTrendPoint[] = []
  let cumulative = 0
  for (const sb of shotBudgets) {
    cumulative += sb.total
    cumulativeTrend.push({
      shotIndex: sb.shotIndex,
      cumulativeBudget: cumulative,
      shotBudget: sb.total,
      timestamp: Date.now(),
    })
  }

  const trendHistory = [...previousTrend, ...cumulativeTrend].slice(-200)

  const suggestions = generateBudgetSuggestions(shotBudgets, totalBudget, budgetLimit)

  const isOverBudget = budgetLimit !== null && totalBudget > budgetLimit
  const overBudgetAmount = isOverBudget && budgetLimit ? totalBudget - budgetLimit : 0

  return {
    shotBudgets,
    totalBudget,
    budgetLimit,
    trendHistory,
    suggestions,
    isOverBudget,
    overBudgetAmount,
  }
}

export function formatCurrency(amount: number): string {
  if (amount >= 10000) {
    return `¥${(amount / 10000).toFixed(1)}万`
  }
  return `¥${amount.toLocaleString()}`
}

export function getCostCategoryLabel(type: string): string {
  const labels: Record<string, string> = {
    actor: '演员',
    location: '场地',
    lighting: '灯光',
    costume: '服装',
    vfx: '特效',
    crew: '工作人员',
    equipment: '设备',
  }
  return labels[type] || type
}

export function getCostCategoryColor(type: string): string {
  const colors: Record<string, string> = {
    actor: '#f59e0b',
    location: '#10b981',
    lighting: '#eab308',
    costume: '#ec4899',
    vfx: '#8b5cf6',
    crew: '#3b82f6',
    equipment: '#64748b',
  }
  return colors[type] || '#6b7280'
}
