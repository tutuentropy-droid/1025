import type { ShotSize, ShotSizeType } from '@/types'

export const SHOT_SIZES: ShotSize[] = [
  {
    type: 'extremeCloseUp',
    label: '大特写',
    description: '聚焦微小细节，如眼睛、一滴泪，放大情绪张力',
    useCases: ['极端情绪', '关键道具', '微小细节', '内心独白'],
  },
  {
    type: 'closeUp',
    label: '特写',
    description: '人物肩部以上，突出面部表情与细微情绪',
    useCases: ['表情刻画', '对话反应', '情感爆发', '内心活动'],
  },
  {
    type: 'medium',
    label: '中景',
    description: '人物腰部或膝盖以上，兼顾表情与肢体语言',
    useCases: ['日常对话', '人物互动', '动作展示', '场景过渡'],
  },
  {
    type: 'long',
    label: '远景',
    description: '人物全身及周围环境，展现空间与氛围',
    useCases: ['环境交代', '人物处境', '运动轨迹', '气氛渲染'],
  },
  {
    type: 'extremeLong',
    label: '大远景',
    description: '广阔场景，人物渺小，突出环境与命运感',
    useCases: ['宏大场景', '孤独感', '自然力量', '史诗感'],
  },
]

const SHOT_SIZE_KEYWORDS: Record<ShotSizeType, string[]> = {
  extremeCloseUp: ['眼睛', '眼泪', '手指', '细节', '瞳孔', '颤抖', '一滴', '嘴角', '眉头'],
  closeUp: ['看着', '凝视', '微笑', '皱眉', '哭泣', '表情', '面容', '脸部', '眼神'],
  medium: ['说', '对话', '拿起', '递给', '站着', '坐下', '转身', '走向', '比划'],
  long: ['走进', '跑出', '穿过', '站在', '远处', '背景', '整个', '周围', '环境'],
  extremeLong: ['山顶', '海边', '天际', '旷野', '城市', '远方', '地平线', '整个世界', '广阔'],
}

export function recommendShotSize(text: string): ShotSize {
  let maxHits = 0
  let matched: ShotSize = SHOT_SIZES[2]

  for (const shot of SHOT_SIZES) {
    const keywords = SHOT_SIZE_KEYWORDS[shot.type]
    const hits = keywords.filter((kw) => text.includes(kw)).length
    if (hits > maxHits) {
      maxHits = hits
      matched = shot
    }
  }

  if (text.length < 15 && maxHits === 0) {
    return SHOT_SIZES[1]
  }
  if (text.length > 60 && maxHits === 0) {
    return SHOT_SIZES[3]
  }

  return matched
}
