import type { Shot, MultiTrackState, TrackItem } from '@/types'
import { generateId } from '@/utils/textUtils'
import { EMOTIONS } from '@/data/emotions'

function createTrackItem(
  shotId: string,
  trackType: TrackItem['trackType'],
  startTime: number,
  duration: number,
  content: string,
  color: string,
): TrackItem {
  return {
    id: generateId(),
    shotId,
    trackType,
    startTime,
    duration,
    content,
    color,
    locked: false,
    muted: false,
  }
}

export function generateMultiTrackFromShots(shots: Shot[]): MultiTrackState {
  const visual: TrackItem[] = []
  const dialogue: TrackItem[] = []
  const bgm: TrackItem[] = []
  const sfx: TrackItem[] = []

  let offset = 0

  for (const shot of shots) {
    const duration = shot.duration ?? 3
    const emotion = EMOTIONS.find((e) => e.type === shot.emotion)

    visual.push(
      createTrackItem(
        shot.id,
        'visual',
        offset,
        duration,
        shot.shotSizeLabel,
        emotion?.color ?? '#f59e0b',
      ),
    )

    if (shot.content.length > 10) {
      dialogue.push(
        createTrackItem(
          shot.id,
          'dialogue',
          offset + duration * 0.2,
          Math.max(1, duration * 0.6),
          '台词/对白',
          '#60a5fa',
        ),
      )
    }

    const bgmKeywords = ['紧张', '悲伤', '快乐', '温馨', '激烈', '温柔', '悬疑', '安静']
    const hasBgm = bgmKeywords.some((k) => shot.content.includes(k)) || shot.emotionIntensity > 60
    if (hasBgm) {
      bgm.push(
        createTrackItem(
          shot.id,
          'bgm',
          offset,
          duration + 0.5,
          emotion?.label ?? '配乐',
          '#a78bfa',
        ),
      )
    }

    const sfxKeywords = ['脚步声', '雨声', '风声', '门', '车', '爆炸', '枪声', '尖叫', '笑声']
    const hasSfx = sfxKeywords.some((k) => shot.content.includes(k))
    if (hasSfx) {
      sfx.push(
        createTrackItem(
          shot.id,
          'sfx',
          offset + duration * 0.3,
          duration * 0.4,
          '音效',
          '#34d399',
        ),
      )
    }

    offset += duration
  }

  return { visual, dialogue, bgm, sfx }
}
