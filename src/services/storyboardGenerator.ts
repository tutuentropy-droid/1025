import type { Shot, Storyboard, DirectorStyleType } from '@/types'
import { findEmotionByKeyword } from '@/data/emotions'
import { recommendShotSize } from '@/data/shotSizes'
import { recommendColorScheme } from '@/data/colorSchemes'
import { recommendCameraMove } from '@/data/cameraMoves'
import { getDirectorStyleByType } from '@/data/directorStyles'
import { parseTextToSegments } from './textParser'
import { splitIntoShots } from './shotSplitter'
import { generateId } from '@/utils/textUtils'

export function generateStoryboard(
  rawText: string,
  directorStyleType: DirectorStyleType = 'none',
): Storyboard {
  const segments = parseTextToSegments(rawText)
  const candidates = splitIntoShots(segments)
  const style = directorStyleType === 'none' ? null : getDirectorStyleByType(directorStyleType)

  const shots: Shot[] = candidates.map((candidate) => {
    const emotion = findEmotionByKeyword(candidate.content, undefined, false, style)
    const shotSize = recommendShotSize(candidate.content, undefined, false, style)
    const colorScheme = recommendColorScheme(emotion.type, undefined, false, style)
    const cameraMove = recommendCameraMove(candidate.content, emotion.type, undefined, false, style)

    const baseDuration = 3 + Math.floor(Math.random() * 5)
    const contentLenFactor = Math.min(candidate.content.length / 40, 4)
    const duration = Math.max(2, Math.round(baseDuration + contentLenFactor))

    const intensityBaseMap: Record<string, number> = {
      joy: 70, sadness: 65, anger: 85, fear: 80, tension: 75,
      peace: 30, love: 60, surprise: 78, mystery: 55, hope: 65,
    }
    const baseIntensity = intensityBaseMap[emotion.type] ?? 50
    const emotionIntensity = Math.max(10, Math.min(100, baseIntensity + Math.floor(Math.random() * 21) - 10))

    return {
      id: generateId(),
      index: candidate.order,
      content: candidate.content,
      emotion: emotion.type,
      emotionLabel: emotion.label,
      shotSize: shotSize.type,
      shotSizeLabel: shotSize.label,
      colorScheme: colorScheme.type,
      colorSchemeLabel: colorScheme.label,
      cameraMove: cameraMove.type,
      cameraMoveLabel: cameraMove.label,
      duration,
      emotionIntensity,
    }
  })

  return {
    shots,
    originalText: rawText,
    createdAt: new Date(),
    directorStyle: directorStyleType,
  }
}

export function regenerateShot(
  storyboard: Storyboard,
  shotId: string,
): Storyboard {
  const style =
    !storyboard.directorStyle || storyboard.directorStyle === 'none'
      ? null
      : getDirectorStyleByType(storyboard.directorStyle)

  const shots = storyboard.shots.map((shot) => {
    if (shot.id !== shotId) return shot

    const emotion = findEmotionByKeyword(shot.content, shot.emotion, true, style)
    const shotSize = recommendShotSize(shot.content, shot.shotSize, true, style)
    const colorScheme = recommendColorScheme(emotion.type, shot.colorScheme, true, style)
    const cameraMove = recommendCameraMove(shot.content, emotion.type, shot.cameraMove, true, style)

    const intensityBaseMap: Record<string, number> = {
      joy: 70, sadness: 65, anger: 85, fear: 80, tension: 75,
      peace: 30, love: 60, surprise: 78, mystery: 55, hope: 65,
    }
    const baseIntensity = intensityBaseMap[emotion.type] ?? 50
    const emotionIntensity = Math.max(10, Math.min(100, baseIntensity + Math.floor(Math.random() * 21) - 10))

    return {
      ...shot,
      id: shotId,
      emotion: emotion.type,
      emotionLabel: emotion.label,
      shotSize: shotSize.type,
      shotSizeLabel: shotSize.label,
      colorScheme: colorScheme.type,
      colorSchemeLabel: colorScheme.label,
      cameraMove: cameraMove.type,
      cameraMoveLabel: cameraMove.label,
      emotionIntensity,
    }
  })

  return { ...storyboard, shots }
}

export function applyStyleToStoryboard(
  storyboard: Storyboard,
  directorStyleType: DirectorStyleType,
): Storyboard {
  const style =
    directorStyleType === 'none' ? null : getDirectorStyleByType(directorStyleType)

  const shots = storyboard.shots.map((shot) => {
    const emotion = findEmotionByKeyword(shot.content, undefined, false, style)
    const shotSize = recommendShotSize(shot.content, undefined, false, style)
    const colorScheme = recommendColorScheme(emotion.type, undefined, false, style)
    const cameraMove = recommendCameraMove(shot.content, emotion.type, undefined, false, style)

    const intensityBaseMap: Record<string, number> = {
      joy: 70, sadness: 65, anger: 85, fear: 80, tension: 75,
      peace: 30, love: 60, surprise: 78, mystery: 55, hope: 65,
    }
    const baseIntensity = intensityBaseMap[emotion.type] ?? 50
    const emotionIntensity = Math.max(10, Math.min(100, baseIntensity + Math.floor(Math.random() * 21) - 10))

    return {
      ...shot,
      emotion: emotion.type,
      emotionLabel: emotion.label,
      shotSize: shotSize.type,
      shotSizeLabel: shotSize.label,
      colorScheme: colorScheme.type,
      colorSchemeLabel: colorScheme.label,
      cameraMove: cameraMove.type,
      cameraMoveLabel: cameraMove.label,
      emotionIntensity,
    }
  })

  return {
    ...storyboard,
    shots,
    directorStyle: directorStyleType,
    createdAt: new Date(),
  }
}

export function reorderShots(
  storyboard: Storyboard,
  fromIndex: number,
  toIndex: number,
): Storyboard {
  if (fromIndex === toIndex) return storyboard
  if (fromIndex < 0 || fromIndex >= storyboard.shots.length) return storyboard
  if (toIndex < 0 || toIndex >= storyboard.shots.length) return storyboard

  const newShots = [...storyboard.shots]
  const [moved] = newShots.splice(fromIndex, 1)
  newShots.splice(toIndex, 0, moved)

  const reindexed = newShots.map((shot, i) => ({ ...shot, index: i }))

  return { ...storyboard, shots: reindexed, createdAt: new Date() }
}

export function updateShotDuration(
  storyboard: Storyboard,
  shotId: string,
  duration: number,
): Storyboard {
  const safeDuration = Math.max(1, Math.min(60, Math.round(duration)))
  const shots = storyboard.shots.map((shot) =>
    shot.id === shotId ? { ...shot, duration: safeDuration } : shot,
  )
  return { ...storyboard, shots, createdAt: new Date() }
}

export function updateShotIntensity(
  storyboard: Storyboard,
  shotId: string,
  intensity: number,
): Storyboard {
  const safeIntensity = Math.max(0, Math.min(100, Math.round(intensity)))
  const shots = storyboard.shots.map((shot) =>
    shot.id === shotId ? { ...shot, emotionIntensity: safeIntensity } : shot,
  )
  return { ...storyboard, shots, createdAt: new Date() }
}

export function deleteShot(
  storyboard: Storyboard,
  shotId: string,
): Storyboard {
  const filtered = storyboard.shots.filter((shot) => shot.id !== shotId)
  const reindexed = filtered.map((shot, i) => ({ ...shot, index: i }))
  return { ...storyboard, shots: reindexed, createdAt: new Date() }
}
