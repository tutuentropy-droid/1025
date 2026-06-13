import type { Shot, Storyboard } from '@/types'
import { findEmotionByKeyword } from '@/data/emotions'
import { recommendShotSize } from '@/data/shotSizes'
import { recommendColorScheme } from '@/data/colorSchemes'
import { recommendCameraMove } from '@/data/cameraMoves'
import { parseTextToSegments } from './textParser'
import { splitIntoShots } from './shotSplitter'
import { generateId } from '@/utils/textUtils'

export function generateStoryboard(rawText: string): Storyboard {
  const segments = parseTextToSegments(rawText)
  const candidates = splitIntoShots(segments)

  const shots: Shot[] = candidates.map((candidate) => {
    const emotion = findEmotionByKeyword(candidate.content)
    const shotSize = recommendShotSize(candidate.content)
    const colorScheme = recommendColorScheme(emotion.type)
    const cameraMove = recommendCameraMove(candidate.content, emotion.type)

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
    }
  })

  return {
    shots,
    originalText: rawText,
    createdAt: new Date(),
  }
}

export function regenerateShot(
  storyboard: Storyboard,
  shotId: string,
): Storyboard {
  const shots = storyboard.shots.map((shot) => {
    if (shot.id !== shotId) return shot

    const emotion = findEmotionByKeyword(shot.content, shot.emotion, true)
    const shotSize = recommendShotSize(shot.content, shot.shotSize, true)
    const colorScheme = recommendColorScheme(emotion.type, shot.colorScheme, true)
    const cameraMove = recommendCameraMove(shot.content, emotion.type, shot.cameraMove, true)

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
