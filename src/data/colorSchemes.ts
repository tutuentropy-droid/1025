import type { ColorScheme, ColorSchemeType, EmotionType, DirectorStyle } from '@/types'
import { applyStyleWeights, pickWeighted } from './directorStyles'

export const COLOR_SCHEMES: ColorScheme[] = [
  {
    type: 'warm',
    label: '暖色调',
    colors: ['#f59e0b', '#ea580c', '#dc2626', '#fbbf24'],
    description: '橙红黄为主，营造温暖、热情、怀旧的氛围',
    emotions: ['joy', 'love', 'hope'],
  },
  {
    type: 'cool',
    label: '冷色调',
    colors: ['#2563eb', '#0891b2', '#6366f1', '#60a5fa'],
    description: '蓝青紫为主，营造冷静、忧郁、科技的氛围',
    emotions: ['sadness', 'fear', 'mystery'],
  },
  {
    type: 'neutral',
    label: '中性色调',
    colors: ['#78716c', '#a8a29e', '#57534e', '#d6d3d1'],
    description: '灰棕米色为主，营造真实、纪实、平淡的氛围',
    emotions: ['peace'],
  },
  {
    type: 'highContrast',
    label: '高对比',
    colors: ['#000000', '#ffffff', '#f59e0b', '#dc2626'],
    description: '明暗对比强烈，营造戏剧化、冲突感',
    emotions: ['anger', 'tension', 'surprise'],
  },
  {
    type: 'monochrome',
    label: '单色片',
    colors: ['#1f2937', '#4b5563', '#9ca3af', '#e5e7eb'],
    description: '黑白灰层次，营造经典、严肃、艺术感',
    emotions: ['sadness', 'mystery', 'peace'],
  },
  {
    type: 'pastel',
    label: '柔粉色调',
    colors: ['#fce7f3', '#ddd6fe', '#bae6fd', '#bbf7d0'],
    description: '低饱和度马卡龙色，营造梦幻、温柔、少女感',
    emotions: ['love', 'joy', 'peace'],
  },
  {
    type: 'noir',
    label: '黑色电影',
    colors: ['#0c0a09', '#1c1917', '#44403c', '#f59e0b'],
    description: '暗部为主加少量高光，营造悬疑、犯罪、复古感',
    emotions: ['mystery', 'fear', 'tension'],
  },
]

export function recommendColorScheme(
  emotion: EmotionType,
  excludeType?: ColorSchemeType,
  preferRandom = false,
  style: DirectorStyle | null = null,
): ColorScheme {
  let candidates: ColorScheme[]

  if (preferRandom) {
    candidates = [...COLOR_SCHEMES]
  } else {
    const directMatched = COLOR_SCHEMES.filter((c) => c.emotions.includes(emotion))
    candidates = directMatched.length > 0 ? directMatched : [...COLOR_SCHEMES]
  }

  if (excludeType) {
    const filtered = candidates.filter((c) => c.type !== excludeType)
    if (filtered.length > 0) {
      candidates = filtered
    } else {
      const allFiltered = COLOR_SCHEMES.filter((c) => c.type !== excludeType)
      if (allFiltered.length > 0) candidates = allFiltered
    }
  }

  if (style && Object.keys(style.colorSchemeWeights).length > 0) {
    const weighted = applyStyleWeights<ColorSchemeType>(
      candidates.map((c) => ({ type: c.type })),
      style.colorSchemeWeights,
    )
    const pickedType = pickWeighted(weighted, excludeType, preferRandom, preferRandom)
    const picked = COLOR_SCHEMES.find((c) => c.type === pickedType)
    if (picked) return picked
  }

  if (preferRandom && candidates.length > 1) {
    return candidates[Math.floor(Math.random() * candidates.length)]
  }

  return candidates[0]
}

export function getColorSchemeByType(type: ColorSchemeType): ColorScheme {
  return COLOR_SCHEMES.find((c) => c.type === type) ?? COLOR_SCHEMES[2]
}
