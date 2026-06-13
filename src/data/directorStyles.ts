import type {
  DirectorStyle,
  DirectorStyleType,
} from '@/types'

export const DIRECTOR_STYLES: DirectorStyle[] = [
  {
    type: 'none',
    label: '无风格',
    icon: '🎬',
    description: '系统默认推荐，不施加风格倾向',
    tags: ['通用', '平衡', '自然'],
    shotSizeWeights: {},
    colorSchemeWeights: {},
    cameraMoveWeights: {},
    emotionWeights: {},
  },
  {
    type: 'wongKarWai',
    label: '王家卫',
    icon: '🌃',
    description: '霓虹都市、情感细腻、慢门拖影、手持跟随',
    tags: ['都市', '情感', '怀旧', '迷幻'],
    shotSizeWeights: {
      extremeCloseUp: 3,
      closeUp: 4,
      medium: 2,
      long: 1,
      extremeLong: 0.5,
    },
    colorSchemeWeights: {
      warm: 4,
      highContrast: 3,
      noir: 2,
      pastel: 1,
    },
    cameraMoveWeights: {
      handheld: 4,
      dolly: 3,
      tracking: 3,
      static: 1,
      zoom: 2,
    },
    emotionWeights: {
      love: 4,
      sadness: 4,
      mystery: 3,
      joy: 1,
      peace: 2,
    },
  },
  {
    type: 'nolan',
    label: '诺兰',
    icon: '🌀',
    description: '宏大叙事、时间交错、IMAX大远景、悬念叠起',
    tags: ['悬疑', '宏大', '结构', '烧脑'],
    shotSizeWeights: {
      extremeLong: 4,
      long: 4,
      medium: 3,
      closeUp: 2,
      extremeCloseUp: 1,
    },
    colorSchemeWeights: {
      cool: 3,
      highContrast: 4,
      monochrome: 2,
      neutral: 2,
    },
    cameraMoveWeights: {
      crane: 4,
      dolly: 4,
      aerial: 3,
      tracking: 3,
      static: 1,
    },
    emotionWeights: {
      tension: 5,
      mystery: 4,
      hope: 3,
      fear: 2,
      surprise: 3,
    },
  },
  {
    type: 'miyazaki',
    label: '宫崎骏',
    icon: '🌿',
    description: '自然诗意、纯真治愈、手绘柔光、飞翔意象',
    tags: ['自然', '治愈', '童真', '幻想'],
    shotSizeWeights: {
      long: 4,
      extremeLong: 3,
      medium: 3,
      closeUp: 2,
      extremeCloseUp: 1,
    },
    colorSchemeWeights: {
      pastel: 4,
      warm: 2,
      cool: 2,
      neutral: 2,
    },
    cameraMoveWeights: {
      aerial: 4,
      crane: 3,
      pan: 3,
      static: 2,
      tilt: 2,
    },
    emotionWeights: {
      peace: 5,
      hope: 4,
      joy: 3,
      love: 3,
      mystery: 2,
    },
  },
  {
    type: 'cyberpunk',
    label: '赛博朋克',
    icon: '🌆',
    description: '霓虹雨夜、科技异化、低光高对比、压迫构图',
    tags: ['科幻', '霓虹', '反乌托邦', '颓废'],
    shotSizeWeights: {
      closeUp: 3,
      extremeCloseUp: 2,
      medium: 2,
      long: 3,
      extremeLong: 2,
    },
    colorSchemeWeights: {
      highContrast: 5,
      cool: 3,
      noir: 4,
      monochrome: 1,
    },
    cameraMoveWeights: {
      handheld: 3,
      dolly: 3,
      zoom: 3,
      static: 1,
      tracking: 2,
    },
    emotionWeights: {
      tension: 4,
      mystery: 4,
      fear: 3,
      sadness: 2,
      anger: 2,
    },
  },
  {
    type: 'filmNoir',
    label: '黑色电影',
    icon: '🎩',
    description: '阴影构图、侦探叙事、低反差黑白、宿命感',
    tags: ['悬疑', '犯罪', '黑白', '复古'],
    shotSizeWeights: {
      closeUp: 3,
      medium: 3,
      long: 2,
      extremeCloseUp: 2,
      extremeLong: 1,
    },
    colorSchemeWeights: {
      noir: 5,
      monochrome: 4,
      highContrast: 3,
      neutral: 1,
    },
    cameraMoveWeights: {
      static: 3,
      dolly: 3,
      pan: 2,
      tracking: 2,
      handheld: 1,
    },
    emotionWeights: {
      mystery: 5,
      tension: 4,
      sadness: 2,
      fear: 3,
      anger: 2,
    },
  },
]

export function getDirectorStyleByType(type: DirectorStyleType): DirectorStyle {
  return DIRECTOR_STYLES.find((s) => s.type === type) ?? DIRECTOR_STYLES[0]
}

export type WeightMap<T extends string> = Partial<Record<T, number>>

export function applyStyleWeights<T extends string>(
  items: { type: T }[],
  weights: WeightMap<T>,
  extraMatchers?: (item: { type: T }) => number,
): { type: T; score: number }[] {
  if (Object.keys(weights).length === 0 && !extraMatchers) {
    return items.map((item) => ({ type: item.type, score: 1 }))
  }

  return items.map((item) => {
    let score = 1
    const weight = weights[item.type]
    if (weight !== undefined) {
      score = weight
    }
    if (extraMatchers) {
      score += extraMatchers(item)
    }
    return { type: item.type, score: Math.max(0.1, score) }
  })
}

export function pickWeighted<T extends string>(
  weighted: { type: T; score: number }[],
  excludeType?: T,
  forceDifferent = false,
  preferRandom = false,
): T {
  let candidates = [...weighted]

  if (excludeType) {
    const filtered = candidates.filter((c) => c.type !== excludeType)
    if (filtered.length > 0) {
      candidates = filtered
    }
  }

  if (forceDifferent && excludeType) {
    candidates = candidates.filter((c) => c.type !== excludeType)
  }

  const maxScore = Math.max(...candidates.map((c) => c.score))
  const topCandidates = candidates.filter((c) => c.score >= maxScore * 0.6)

  if (preferRandom || forceDifferent) {
    const totalScore = topCandidates.reduce((s, c) => s + c.score, 0)
    let rand = Math.random() * totalScore
    for (const c of topCandidates) {
      rand -= c.score
      if (rand <= 0) return c.type
    }
    return topCandidates[topCandidates.length - 1].type
  }

  topCandidates.sort((a, b) => b.score - a.score)
  return topCandidates[0].type
}
