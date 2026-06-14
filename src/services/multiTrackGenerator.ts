import type { Shot, MultiTrackState, TrackItem } from '@/types'
import { generateId } from '@/utils/textUtils'
import { EMOTIONS } from '@/data/emotions'

const BGM_MAP: Record<string, { label: string; color: string }> = {
  joy: { label: '欢快旋律', color: '#fbbf24' },
  sadness: { label: '低沉弦乐', color: '#60a5fa' },
  anger: { label: '激昂鼓点', color: '#ef4444' },
  fear: { label: '悬疑低音', color: '#6b7280' },
  tension: { label: '紧迫节拍', color: '#a855f7' },
  peace: { label: '舒缓钢琴', color: '#34d399' },
  love: { label: '浪漫提琴', color: '#f472b6' },
  surprise: { label: '突变音效', color: '#fb923c' },
  mystery: { label: '神秘氛围', color: '#6366f1' },
  hope: { label: '光明号角', color: '#84cc16' },
}

const SFX_MAP: Record<string, { label: string; color: string }> = {
  joy: { label: '欢呼声/铃铛', color: '#fbbf24' },
  sadness: { label: '雨声/风声', color: '#60a5fa' },
  anger: { label: '碎裂声/金属', color: '#ef4444' },
  fear: { label: '心跳/脚步声', color: '#6b7280' },
  tension: { label: '钟表/电流', color: '#a855f7' },
  peace: { label: '鸟鸣/溪流', color: '#34d399' },
  love: { label: '心跳/轻语', color: '#f472b6' },
  surprise: { label: '冲击/闪烁', color: '#fb923c' },
  mystery: { label: '回响/金属', color: '#6366f1' },
  hope: { label: '钟声/风铃', color: '#84cc16' },
}

export function generateMultiTrackFromShots(shots: Shot[]): MultiTrackState {
  const visual: TrackItem[] = []
  const dialogue: TrackItem[] = []
  const bgm: TrackItem[] = []
  const sfx: TrackItem[] = []

  let accTime = 0

  for (const shot of shots) {
    const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
    const emotionColor = emotion?.color ?? '#f59e0b'
    const bgmInfo = BGM_MAP[shot.emotion] ?? { label: '背景音乐', color: '#f59e0b' }
    const sfxInfo = SFX_MAP[shot.emotion] ?? { label: '环境音效', color: '#f59e0b' }

    visual.push({
      id: generateId(),
      shotId: shot.id,
      trackType: 'visual',
      startTime: accTime,
      duration: shot.duration,
      content: `${shot.shotSizeLabel} · ${shot.cameraMoveLabel} · ${shot.emotionLabel}`,
      color: emotionColor,
      locked: false,
      muted: false,
    })

    dialogue.push({
      id: generateId(),
      shotId: shot.id,
      trackType: 'dialogue',
      startTime: accTime + 0.3,
      duration: Math.max(1, shot.duration - 0.6),
      content: shot.content,
      color: '#a78bfa',
      locked: false,
      muted: false,
    })

    bgm.push({
      id: generateId(),
      shotId: shot.id,
      trackType: 'bgm',
      startTime: accTime,
      duration: shot.duration + 1,
      content: bgmInfo.label,
      color: bgmInfo.color,
      locked: false,
      muted: false,
    })

    sfx.push({
      id: generateId(),
      shotId: shot.id,
      trackType: 'sfx',
      startTime: accTime + 0.2,
      duration: Math.min(shot.duration, 2.5),
      content: sfxInfo.label,
      color: sfxInfo.color,
      locked: false,
      muted: false,
    })

    accTime += shot.duration
  }

  return { visual, dialogue, bgm, sfx }
}

export function moveTrackItem(
  state: MultiTrackState,
  itemId: string,
  trackType: string,
  deltaStartTime: number,
  linkMode: boolean,
): MultiTrackState {
  const track = state[trackType as keyof MultiTrackState]
  const item = track.find((i) => i.id === itemId)
  if (!item) return state

  const newStartTime = Math.max(0, item.startTime + deltaStartTime)

  const linkedShotIds = linkMode ? [item.shotId] : []

  const newState: MultiTrackState = {
    visual: [...state.visual],
    dialogue: [...state.dialogue],
    bgm: [...state.bgm],
    sfx: [...state.sfx],
  }

  const targetTrack = newState[trackType as keyof MultiTrackState]
  const idx = targetTrack.findIndex((i) => i.id === itemId)
  if (idx !== -1) {
    targetTrack[idx] = { ...targetTrack[idx], startTime: newStartTime }
  }

  if (linkMode && linkedShotIds.length > 0) {
    for (const key of Object.keys(newState) as (keyof MultiTrackState)[]) {
      if (key === trackType) continue
      const t = newState[key]
      for (let i = 0; i < t.length; i++) {
        if (t[i].shotId === item.shotId) {
          t[i] = { ...t[i], startTime: Math.max(0, t[i].startTime + deltaStartTime) }
        }
      }
    }
  }

  return newState
}

export function resizeTrackItem(
  state: MultiTrackState,
  itemId: string,
  trackType: string,
  newDuration: number,
  linkMode: boolean = false,
): MultiTrackState {
  const safe = Math.max(0.5, Math.min(60, Math.round(newDuration * 10) / 10))
  const newState: MultiTrackState = {
    visual: [...state.visual],
    dialogue: [...state.dialogue],
    bgm: [...state.bgm],
    sfx: [...state.sfx],
  }

  const track = newState[trackType as keyof MultiTrackState]
  const idx = track.findIndex((i) => i.id === itemId)
  if (idx === -1) return newState

  const targetItem = track[idx]
  const oldDuration = targetItem.duration
  const deltaDuration = safe - oldDuration

  track[idx] = { ...targetItem, duration: safe }

  if (linkMode && deltaDuration !== 0) {
    for (const key of Object.keys(newState) as (keyof MultiTrackState)[]) {
      if (key === trackType) continue
      const t = newState[key]
      for (let i = 0; i < t.length; i++) {
        if (t[i].shotId === targetItem.shotId) {
          let newDur: number
          if (key === 'dialogue') {
            newDur = Math.max(1, t[i].duration + deltaDuration)
          } else if (key === 'bgm') {
            newDur = Math.max(1.5, t[i].duration + deltaDuration)
          } else if (key === 'sfx') {
            newDur = Math.min(Math.max(0.5, t[i].duration + deltaDuration), 2.5 + deltaDuration)
          } else {
            newDur = Math.max(0.5, t[i].duration + deltaDuration)
          }
          t[i] = { ...t[i], duration: Math.round(newDur * 10) / 10 }
        }
      }
    }
  }

  return newState
}

export function toggleTrackItemMute(
  state: MultiTrackState,
  itemId: string,
  trackType: string,
): MultiTrackState {
  const newState: MultiTrackState = {
    visual: [...state.visual],
    dialogue: [...state.dialogue],
    bgm: [...state.bgm],
    sfx: [...state.sfx],
  }

  const track = newState[trackType as keyof MultiTrackState]
  const idx = track.findIndex((i) => i.id === itemId)
  if (idx !== -1) {
    track[idx] = { ...track[idx], muted: !track[idx].muted }
  }

  return newState
}

export function toggleTrackItemLock(
  state: MultiTrackState,
  itemId: string,
  trackType: string,
): MultiTrackState {
  const newState: MultiTrackState = {
    visual: [...state.visual],
    dialogue: [...state.dialogue],
    bgm: [...state.bgm],
    sfx: [...state.sfx],
  }

  const track = newState[trackType as keyof MultiTrackState]
  const idx = track.findIndex((i) => i.id === itemId)
  if (idx !== -1) {
    track[idx] = { ...track[idx], locked: !track[idx].locked }
  }

  return newState
}
