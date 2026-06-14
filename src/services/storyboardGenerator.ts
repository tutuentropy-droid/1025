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
    const baseDuration = Math.max(2, Math.min(8, Math.ceil(candidate.content.length / 12)))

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
      duration: baseDuration,
      emotionIntensity: 50 + Math.floor(Math.random() * 40),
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
    }
  })

  return {
    ...storyboard,
    shots,
    directorStyle: directorStyleType,
    createdAt: new Date(),
  }
}

export function deleteShot(
  storyboard: Storyboard,
  shotId: string,
): Storyboard {
  const newShots = storyboard.shots
    .filter((s) => s.id !== shotId)
    .map((s, i) => ({ ...s, index: i }))
  return { ...storyboard, shots: newShots, createdAt: new Date() }
}
