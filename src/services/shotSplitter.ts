import type { ParsedSegment } from './textParser'

export interface ShotCandidate {
  content: string
  order: number
}

export function splitIntoShots(segments: ParsedSegment[]): ShotCandidate[] {
  const candidates: ShotCandidate[] = []
  let order = 1

  for (const segment of segments) {
    if (segment.text.length > 80 && segment.hasAction && segment.hasDescription) {
      const mid = Math.floor(segment.text.length / 2)
      let splitPoint = mid

      for (let i = mid; i < segment.text.length; i++) {
        if (['，', '。', '；', '、'].includes(segment.text[i])) {
          splitPoint = i + 1
          break
        }
      }

      const first = segment.text.slice(0, splitPoint).trim()
      const second = segment.text.slice(splitPoint).trim()

      if (first) {
        candidates.push({ content: first, order: order++ })
      }
      if (second) {
        candidates.push({ content: second, order: order++ })
      }
    } else {
      candidates.push({ content: segment.text, order: order++ })
    }
  }

  return candidates
}
