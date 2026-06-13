import type { CameraMove, CameraMoveType, EmotionType, DirectorStyle } from '@/types'
import { applyStyleWeights, pickWeighted } from './directorStyles'

export const CAMERA_MOVES: CameraMove[] = [
  {
    type: 'static',
    label: '固定镜头',
    description: '镜头完全静止，营造客观、稳定、凝视感',
    emotions: ['peace', 'mystery', 'sadness'],
  },
  {
    type: 'pan',
    label: '横摇',
    description: '镜头水平转动，展示环境或跟随人物',
    emotions: ['peace', 'mystery', 'surprise'],
  },
  {
    type: 'tilt',
    label: '竖摇',
    description: '镜头垂直上下摇动，展示高度或揭示信息',
    emotions: ['hope', 'fear', 'surprise'],
  },
  {
    type: 'dolly',
    label: '推轨',
    description: '镜头沿轨道前后移动，推进或拉远强调关系',
    emotions: ['tension', 'love', 'mystery'],
  },
  {
    type: 'tracking',
    label: '跟拍',
    description: '镜头跟随主体移动，保持距离感与沉浸感',
    emotions: ['tension', 'joy', 'anger'],
  },
  {
    type: 'crane',
    label: '摇臂',
    description: '镜头升降或大范围运动，营造史诗感或上帝视角',
    emotions: ['hope', 'sadness', 'peace'],
  },
  {
    type: 'handheld',
    label: '手持',
    description: '镜头轻微晃动，营造真实感、紧张感或临场感',
    emotions: ['anger', 'fear', 'tension', 'surprise'],
  },
  {
    type: 'zoom',
    label: '变焦',
    description: '焦距变化放大或缩小主体，制造惊讶或压迫感',
    emotions: ['surprise', 'tension', 'fear'],
  },
  {
    type: 'aerial',
    label: '航拍',
    description: '高空俯拍，展示宏大场景或人物渺小感',
    emotions: ['hope', 'peace', 'sadness'],
  },
]

const CAMERA_MOVE_KEYWORDS: Record<CameraMoveType, string[]> = {
  static: ['静静', '凝视', '静止', '站着', '坐着', '安静', '不动'],
  pan: ['环顾', '扫视', '看向四周', '转头看', '横移'],
  tilt: ['抬头', '仰望', '低头', '俯瞰', '从上到下', '升起'],
  dolly: ['慢慢靠近', '推近', '拉开', '逐渐远去', '缓缓'],
  tracking: ['跟着', '追逐', '奔跑', '追赶', '走向前', '一路'],
  crane: ['升起', '俯瞰', '俯视', '从高处', '天空视角'],
  handheld: ['颤抖', '紧张', '混乱', '狂奔', '搏斗', '挣扎'],
  zoom: ['突然放大', '特写拉', '聚焦', '瞬间', '猛地'],
  aerial: ['航拍', '高空', '山顶', '广阔', '全景', '大地'],
}

export function recommendCameraMove(
  text: string,
  emotion: EmotionType,
  excludeType?: CameraMoveType,
  preferRandom = false,
  style: DirectorStyle | null = null,
): CameraMove {
  let candidates: CameraMove[] = []

  if (preferRandom) {
    candidates = [...CAMERA_MOVES]
  } else {
    const scored: { move: CameraMove; hits: number }[] = []

    for (const move of CAMERA_MOVES) {
      const keywords = CAMERA_MOVE_KEYWORDS[move.type]
      const hits = keywords.filter((kw) => text.includes(kw)).length
      scored.push({ move, hits })
    }

    scored.sort((a, b) => b.hits - a.hits)

    const maxHits = scored[0]?.hits ?? 0

    if (maxHits > 0) {
      candidates = scored
        .filter((s) => s.hits >= Math.max(0, maxHits - 1))
        .map((s) => s.move)
    }

    if (candidates.length === 0) {
      const emotionMatched = CAMERA_MOVES.filter((m) => m.emotions.includes(emotion))
      candidates = emotionMatched.length > 0 ? emotionMatched : [...CAMERA_MOVES]
    }
  }

  if (excludeType) {
    const filtered = candidates.filter((c) => c.type !== excludeType)
    if (filtered.length > 0) {
      candidates = filtered
    } else {
      const allFiltered = CAMERA_MOVES.filter((c) => c.type !== excludeType)
      if (allFiltered.length > 0) candidates = allFiltered
    }
  }

  if (style && Object.keys(style.cameraMoveWeights).length > 0) {
    const weighted = applyStyleWeights<CameraMoveType>(
      candidates.map((c) => ({ type: c.type })),
      style.cameraMoveWeights,
    )
    const pickedType = pickWeighted(weighted, excludeType, preferRandom, preferRandom)
    const picked = CAMERA_MOVES.find((c) => c.type === pickedType)
    if (picked) return picked
  }

  if (preferRandom && candidates.length > 1) {
    return candidates[Math.floor(Math.random() * candidates.length)]
  }

  return candidates[0]
}
