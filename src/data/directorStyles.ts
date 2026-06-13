import type {
  DirectorStyle,
  DirectorStyleType,
  ShotSizeType,
  ColorSchemeType,
  CameraMoveType,
  EmotionType,
} from '@/types'

export const DIRECTOR_STYLES: DirectorStyle[] = [
  {
    type: 'none',
    label: '无偏好',
    icon: '🎬',
    description: '不施加风格倾向，完全基于文本内容智能推荐',
    tags: ['通用', '自由', '智能'],
    shotSizeWeights: {},
    colorSchemeWeights: {},
    cameraMoveWeights: {},
    emotionWeights: {},
  },
  {
    type: 'wongKarWai',
    label: '王家卫',
    icon: '🌃',
    description: '高饱和暖色调、慢镜头感、近景特写偏多，营造暧昧而疏离的都市浪漫',
    tags: ['高饱和', '暖色调', '慢镜头', '近景多', '都市孤独'],
    shotSizeWeights: {
      extremeCloseUp: 5,
      closeUp: 4,
      medium: 2,
      long: 1,
      extremeLong: 1,
    },
    colorSchemeWeights: {
      warm: 5,
      highContrast: 3,
      pastel: 1,
      cool: 1,
      neutral: 1,
      monochrome: 1,
      noir: 1,
    },
    cameraMoveWeights: {
      static: 3,
      dolly: 4,
      handheld: 2,
      pan: 2,
      tilt: 1,
      tracking: 1,
      crane: 1,
      zoom: 1,
      aerial: 1,
    },
    emotionWeights: {
      love: 4,
      sadness: 4,
      mystery: 3,
      peace: 2,
      hope: 1,
      joy: 1,
      anger: 1,
      fear: 1,
      tension: 2,
      surprise: 1,
    },
  },
  {
    type: 'nolan',
    label: '诺兰',
    icon: '🌀',
    description: '宏大叙事与悬疑结构，大远景与跟拍结合，高对比色调强调戏剧张力',
    tags: ['宏大', '悬疑', '高对比', '跟拍', '时空感'],
    shotSizeWeights: {
      extremeLong: 4,
      long: 5,
      medium: 3,
      closeUp: 2,
      extremeCloseUp: 1,
    },
    colorSchemeWeights: {
      highContrast: 5,
      cool: 3,
      noir: 3,
      monochrome: 2,
      neutral: 2,
      warm: 1,
      pastel: 1,
    },
    cameraMoveWeights: {
      tracking: 5,
      crane: 4,
      dolly: 3,
      aerial: 4,
      handheld: 3,
      pan: 2,
      tilt: 2,
      static: 1,
      zoom: 2,
    },
    emotionWeights: {
      mystery: 5,
      tension: 5,
      hope: 3,
      fear: 3,
      surprise: 3,
      sadness: 2,
      anger: 2,
      joy: 1,
      love: 1,
      peace: 1,
    },
  },
  {
    type: 'miyazaki',
    label: '宫崎骏',
    icon: '🌿',
    description: '治愈柔粉色调、自然远景与细腻中景，缓慢运镜传递温暖与奇幻',
    tags: ['治愈', '柔粉', '自然', '温暖', '奇幻'],
    shotSizeWeights: {
      long: 4,
      extremeLong: 3,
      medium: 5,
      closeUp: 3,
      extremeCloseUp: 2,
    },
    colorSchemeWeights: {
      pastel: 5,
      warm: 3,
      neutral: 2,
      cool: 2,
      highContrast: 1,
      monochrome: 1,
      noir: 1,
    },
    cameraMoveWeights: {
      static: 3,
      pan: 4,
      crane: 3,
      aerial: 3,
      dolly: 2,
      tilt: 3,
      tracking: 1,
      handheld: 1,
      zoom: 1,
    },
    emotionWeights: {
      peace: 5,
      hope: 5,
      joy: 4,
      love: 3,
      surprise: 2,
      mystery: 2,
      sadness: 2,
      tension: 1,
      fear: 1,
      anger: 1,
    },
  },
  {
    type: 'cyberpunk',
    label: '赛博朋克',
    icon: '🌆',
    description: '冷色调霓虹、高对比暗部、密集近景特写，手持镜头营造压迫感与未来感',
    tags: ['霓虹', '冷色', '高对比', '近景', '未来感'],
    shotSizeWeights: {
      closeUp: 4,
      extremeCloseUp: 4,
      medium: 3,
      long: 2,
      extremeLong: 2,
    },
    colorSchemeWeights: {
      cool: 5,
      highContrast: 5,
      noir: 3,
      monochrome: 2,
      warm: 1,
      pastel: 1,
      neutral: 1,
    },
    cameraMoveWeights: {
      handheld: 5,
      dolly: 3,
      zoom: 4,
      tracking: 3,
      crane: 2,
      aerial: 2,
      pan: 2,
      tilt: 2,
      static: 1,
    },
    emotionWeights: {
      tension: 5,
      mystery: 4,
      fear: 4,
      anger: 2,
      surprise: 3,
      sadness: 2,
      hope: 1,
      joy: 1,
      love: 1,
      peace: 1,
    },
  },
  {
    type: 'filmNoir',
    label: '黑色电影',
    icon: '🕵️',
    description: '暗部主导的高对比黑白、倾斜构图、烟与阴影的神秘氛围',
    tags: ['黑白', '高对比', '悬疑', '阴影', '犯罪'],
    shotSizeWeights: {
      medium: 4,
      closeUp: 3,
      long: 3,
      extremeCloseUp: 2,
      extremeLong: 2,
    },
    colorSchemeWeights: {
      noir: 5,
      monochrome: 5,
      highContrast: 4,
      cool: 2,
      neutral: 2,
      warm: 1,
      pastel: 1,
    },
    cameraMoveWeights: {
      static: 3,
      dolly: 3,
      handheld: 2,
      pan: 3,
      tilt: 2,
      tracking: 2,
      crane: 1,
      zoom: 2,
      aerial: 1,
    },
    emotionWeights: {
      mystery: 5,
      tension: 5,
      fear: 3,
      anger: 3,
      sadness: 3,
      surprise: 2,
      love: 1,
      hope: 1,
      joy: 1,
      peace: 1,
    },
  },
]

export function getDirectorStyleByType(type: DirectorStyleType): DirectorStyle {
  return DIRECTOR_STYLES.find((s) => s.type === type) ?? DIRECTOR_STYLES[0]
}

function applyWeights<T extends string>(
  baseHits: number,
  weights: Partial<Record<T, number>>,
  type: T,
): number {
  const weight = weights[type] ?? 1
  return baseHits * weight
}

export function scoreShotSizeWithStyle(
  baseHits: number,
  shotSizeType: ShotSizeType,
  style: DirectorStyle | null,
): number {
  if (!style || style.type === 'none') return baseHits
  return applyWeights(baseHits, style.shotSizeWeights, shotSizeType)
}

export function scoreColorSchemeWithStyle(
  baseHits: number,
  colorSchemeType: ColorSchemeType,
  style: DirectorStyle | null,
): number {
  if (!style || style.type === 'none') return baseHits
  return applyWeights(baseHits, style.colorSchemeWeights, colorSchemeType)
}

export function scoreCameraMoveWithStyle(
  baseHits: number,
  cameraMoveType: CameraMoveType,
  style: DirectorStyle | null,
): number {
  if (!style || style.type === 'none') return baseHits
  return applyWeights(baseHits, style.cameraMoveWeights, cameraMoveType)
}

export function scoreEmotionWithStyle(
  baseHits: number,
  emotionType: EmotionType,
  style: DirectorStyle | null,
): number {
  if (!style || style.type === 'none') return baseHits
  return applyWeights(baseHits, style.emotionWeights, emotionType)
}
