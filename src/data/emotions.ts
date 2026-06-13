import type { Emotion, DirectorStyle, EmotionType } from '@/types'
import { applyStyleWeights, pickWeighted } from './directorStyles'

export const EMOTIONS: Emotion[] = [
  {
    type: 'joy',
    label: '喜悦',
    keywords: ['笑', '开心', '高兴', '快乐', '兴奋', '欢呼', '庆祝', '幸福', '甜蜜', '愉快'],
    color: '#fbbf24',
    description: '明亮欢快的情绪，适合阳光、温暖的场景',
  },
  {
    type: 'sadness',
    label: '悲伤',
    keywords: ['哭', '流泪', '难过', '伤心', '绝望', '孤独', '失落', '痛苦', '心碎', '沮丧'],
    color: '#60a5fa',
    description: '深沉忧郁的情绪，适合雨天、夜晚的场景',
  },
  {
    type: 'anger',
    label: '愤怒',
    keywords: ['怒', '生气', '咆哮', '摔', '骂', '仇恨', '暴怒', '愤怒', '气愤', '恼火'],
    color: '#ef4444',
    description: '激烈爆发的情绪，适合冲突、对抗的场景',
  },
  {
    type: 'fear',
    label: '恐惧',
    keywords: ['怕', '害怕', '恐惧', '颤抖', '惊慌', '惊悚', '恐怖', '畏惧', '胆寒', '害怕'],
    color: '#6b7280',
    description: '紧张不安的情绪，适合黑暗、未知的场景',
  },
  {
    type: 'tension',
    label: '紧张',
    keywords: ['紧张', '屏住', '凝视', '对峙', '僵持', '悬念', '紧绷', '焦虑', '紧迫', '危急'],
    color: '#a855f7',
    description: '悬而未决的情绪，适合追逐、倒计时的场景',
  },
  {
    type: 'peace',
    label: '宁静',
    keywords: ['静', '宁静', '平静', '安详', '放松', '悠然', '静谧', '安宁', '平和', '舒缓'],
    color: '#34d399',
    description: '和谐安定的情绪，适合自然、冥想的场景',
  },
  {
    type: 'love',
    label: '爱意',
    keywords: ['爱', '温柔', '拥抱', '亲吻', '浪漫', '甜蜜', '深情', '依恋', '温暖', '心动'],
    color: '#f472b6',
    description: '温柔深情的情绪，适合亲密、浪漫的场景',
  },
  {
    type: 'surprise',
    label: '惊讶',
    keywords: ['惊', '惊讶', '震惊', '意外', '突然', '愕然', '诧异', '惊奇', '惊喜', '吃惊'],
    color: '#fb923c',
    description: '突发转折的情绪，适合揭示、反转的场景',
  },
  {
    type: 'mystery',
    label: '神秘',
    keywords: ['神秘', '迷雾', '疑惑', '秘密', '悬疑', '诡异', '离奇', '未知', '深邃', '暗藏'],
    color: '#6366f1',
    description: '扑朔迷离的情绪，适合推理、探索的场景',
  },
  {
    type: 'hope',
    label: '希望',
    keywords: ['希望', '曙光', '期待', '梦想', '信念', '曙光', '新生', '憧憬', '向往', '未来'],
    color: '#84cc16',
    description: '充满期待的情绪，适合日出、启程的场景',
  },
]

export function findEmotionByKeyword(
  text: string,
  excludeType?: Emotion['type'],
  forceDifferent = false,
  style: DirectorStyle | null = null,
): Emotion {
  const scored: { emotion: Emotion; hits: number }[] = []

  for (const emotion of EMOTIONS) {
    const hits = emotion.keywords.filter((kw) => text.includes(kw)).length
    scored.push({ emotion, hits })
  }

  scored.sort((a, b) => b.hits - a.hits)

  let candidates: Emotion[] = []
  const maxHits = scored[0]?.hits ?? 0

  if (forceDifferent) {
    candidates = [...EMOTIONS]
  } else {
    if (maxHits > 0) {
      candidates = scored.filter((s) => s.hits >= Math.max(0, maxHits - 1)).map((s) => s.emotion)
    }
    if (candidates.length === 0) {
      candidates = [...EMOTIONS]
    }
  }

  if (excludeType) {
    const filtered = candidates.filter((c) => c.type !== excludeType)
    candidates = filtered.length > 0 ? filtered : EMOTIONS.filter((e) => e.type !== excludeType)
  }

  if (style && Object.keys(style.emotionWeights).length > 0) {
    const weighted = applyStyleWeights<EmotionType>(
      candidates.map((c) => ({ type: c.type })),
      style.emotionWeights,
    )
    const pickedType = pickWeighted(weighted, excludeType, forceDifferent, forceDifferent)
    const picked = EMOTIONS.find((e) => e.type === pickedType)
    if (picked) return picked
  }

  if (forceDifferent && candidates.length > 1) {
    return candidates[Math.floor(Math.random() * candidates.length)]
  }

  return candidates[0]
}
