import { splitSentences, mergeShortSentences } from '@/utils/textUtils'

export interface ParsedSegment {
  text: string
  hasAction: boolean
  hasDialogue: boolean
  hasDescription: boolean
}

const ACTION_KEYWORDS = [
  '跑', '走', '站', '坐', '拿', '推', '拉', '打', '拥抱', '亲吻',
  '转身', '抬头', '低头', '看', '凝视', '哭', '笑', '颤抖', '放下',
  '举起', '扔', '摔', '跑', '冲', '追', '躲', '开门', '关门',
]

const DIALOGUE_MARKERS = ['"', '「', '」', '“', '”', '：', '说', '喊', '叫', '问']

export function parseTextToSegments(rawText: string): ParsedSegment[] {
  const sentences = splitSentences(rawText)
  const merged = mergeShortSentences(sentences, 10)

  return merged.map((text) => ({
    text,
    hasAction: ACTION_KEYWORDS.some((kw) => text.includes(kw)),
    hasDialogue: DIALOGUE_MARKERS.some((m) => text.includes(m)),
    hasDescription: !ACTION_KEYWORDS.slice(0, 10).some((kw) => text.includes(kw)) && text.length > 15,
  }))
}

export function analyzeTextDensity(segments: ParsedSegment[]): number[] {
  return segments.map((s) => {
    let score = 1
    if (s.hasAction) score += 1
    if (s.hasDialogue) score += 0.5
    if (s.text.length > 40) score += 0.5
    return score
  })
}
