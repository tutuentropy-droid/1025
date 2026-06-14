import { useState, useCallback, useMemo } from 'react'
import type {
  Storyboard,
  DirectorModeState,
  DirectorSnapshot,
  Shot,
  DirectorChangeType,
} from '@/types'
import {
  analyzeDirectorChanges,
  createChangeAction,
  readjustShotsAfterChange,
  extractCharacters,
  extractScene,
  extractDialogue,
} from '@/services/directorChangeAnalysis'
import { generateId } from '@/utils/textUtils'
import { findEmotionByKeyword } from '@/data/emotions'
import { recommendShotSize } from '@/data/shotSizes'
import { recommendColorScheme } from '@/data/colorSchemes'
import { recommendCameraMove } from '@/data/cameraMoves'
import { getDirectorStyleByType } from '@/data/directorStyles'

export function useDirectorMode(
  storyboard: Storyboard | null,
  onStoryboardChange: (sb: Storyboard) => void,
) {
  const [directorMode, setDirectorMode] = useState<DirectorModeState>({
    isActive: false,
    baselineStoryboard: null,
    changes: [],
    analysis: null,
    snapshots: [],
    activeSnapshotId: null,
  })

  const toggleDirectorMode = useCallback(() => {
    setDirectorMode((prev) => {
      if (prev.isActive) {
        return {
          ...prev,
          isActive: false,
          analysis: null,
        }
      }
      if (!storyboard) return prev
      return {
        ...prev,
        isActive: true,
        baselineStoryboard: JSON.parse(JSON.stringify(storyboard)),
        changes: [],
        analysis: null,
      }
    })
  }, [storyboard])

  const addChange = useCallback(
    (type: DirectorChangeType, description: string, metadata: Record<string, any> = {}, shotId?: string) => {
      const action = createChangeAction(type, description, metadata, shotId)
      setDirectorMode((prev) => {
        const newChanges = [...prev.changes, action]
        return { ...prev, changes: newChanges }
      })
      return action
    },
    [],
  )

  const runAnalysis = useCallback(() => {
    if (!storyboard || !directorMode.baselineStoryboard) return

    const analysis = analyzeDirectorChanges(
      directorMode.baselineStoryboard,
      storyboard,
      directorMode.changes,
    )
    setDirectorMode((prev) => ({ ...prev, analysis }))
  }, [storyboard, directorMode.baselineStoryboard, directorMode.changes])

  const removeCharacter = useCallback(
    (characterName: string) => {
      if (!storyboard || !directorMode.baselineStoryboard) return false

      const style =
        !storyboard.directorStyle || storyboard.directorStyle === 'none'
          ? null
          : getDirectorStyleByType(storyboard.directorStyle)

      const newShots: Shot[] = []
      let affectedCount = 0

      storyboard.shots.forEach((shot) => {
        const charsInShot = extractCharacters(shot.content)
        if (charsInShot.includes(characterName)) {
          affectedCount++
          let newContent = shot.content
          const patterns = [
            new RegExp(`${characterName}[说说道喊叫问答笑哭]`, 'g'),
            new RegExp(`${characterName}[:：]`, 'g'),
            new RegExp(characterName, 'g'),
          ]
          patterns.forEach((p) => {
            newContent = newContent.replace(p, '').trim()
          })
          newContent = newContent.replace(/[，,。！!?？\s]+$/, '').trim()

          if (newContent.length > 0) {
            const emotion = findEmotionByKeyword(newContent, undefined, false, style)
            const shotSize = recommendShotSize(newContent, undefined, false, style)
            const colorScheme = recommendColorScheme(emotion.type, undefined, false, style)
            const cameraMove = recommendCameraMove(newContent, emotion.type, undefined, false, style)

            newShots.push({
              ...shot,
              content: newContent,
              emotion: emotion.type,
              emotionLabel: emotion.label,
              shotSize: shotSize.type,
              shotSizeLabel: shotSize.label,
              colorScheme: colorScheme.type,
              colorSchemeLabel: colorScheme.label,
              cameraMove: cameraMove.type,
              cameraMoveLabel: cameraMove.label,
            })
          }
        } else {
          newShots.push(shot)
        }
      })

      const reindexedShots = newShots.map((s, i) => ({ ...s, index: i }))
      const newStoryboard = { ...storyboard, shots: reindexedShots }

      addChange(
        'removeCharacter',
        `删减角色「${characterName}」，影响${affectedCount}个镜头`,
        { characterName, affectedCount },
      )

      onStoryboardChange(newStoryboard)
      return true
    },
    [storyboard, directorMode.baselineStoryboard, addChange, onStoryboardChange],
  )

  const replaceScene = useCallback(
    (oldScene: string, newScene: string) => {
      if (!storyboard || !directorMode.baselineStoryboard) return false

      let affectedCount = 0
      const newShots = storyboard.shots.map((shot) => {
        if (shot.content.includes(oldScene)) {
          affectedCount++
          const newContent = shot.content.replace(new RegExp(oldScene, 'g'), newScene)
          return { ...shot, content: newContent }
        }
        return shot
      })

      const adjusted = readjustShotsAfterChange(
        { ...storyboard, shots: newShots },
        newShots.filter((s, i) => s.content !== storyboard.shots[i].content).map((s) => s.id),
      )

      addChange(
        'replaceScene',
        `场景「${oldScene}」更换为「${newScene}」，影响${affectedCount}个镜头`,
        { oldScene, newScene, affectedCount },
      )

      onStoryboardChange(adjusted)
      return true
    },
    [storyboard, directorMode.baselineStoryboard, addChange, onStoryboardChange],
  )

  const modifyDialogue = useCallback(
    (shotId: string, oldDialogue: string, newDialogue: string) => {
      if (!storyboard || !directorMode.baselineStoryboard) return false

      const shot = storyboard.shots.find((s) => s.id === shotId)
      if (!shot) return false

      const newContent = shot.content.replace(oldDialogue, newDialogue)

      const style =
        !storyboard.directorStyle || storyboard.directorStyle === 'none'
          ? null
          : getDirectorStyleByType(storyboard.directorStyle)

      const emotion = findEmotionByKeyword(newContent, undefined, false, style)
      const shotSize = recommendShotSize(newContent, undefined, false, style)
      const colorScheme = recommendColorScheme(emotion.type, undefined, false, style)
      const cameraMove = recommendCameraMove(newContent, emotion.type, undefined, false, style)

      const newShots = storyboard.shots.map((s) =>
        s.id === shotId
          ? {
              ...s,
              content: newContent,
              emotion: emotion.type,
              emotionLabel: emotion.label,
              shotSize: shotSize.type,
              shotSizeLabel: shotSize.label,
              colorScheme: colorScheme.type,
              colorSchemeLabel: colorScheme.label,
              cameraMove: cameraMove.type,
              cameraMoveLabel: cameraMove.label,
            }
          : s,
      )

      addChange(
        'modifyDialogue',
        `修改对白：「${oldDialogue.slice(0, 20)}...」→「${newDialogue.slice(0, 20)}...」`,
        { oldDialogue, newDialogue },
        shotId,
      )

      onStoryboardChange({ ...storyboard, shots: newShots })
      return true
    },
    [storyboard, directorMode.baselineStoryboard, addChange, onStoryboardChange],
  )

  const reorderShots = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (!storyboard || !directorMode.baselineStoryboard) return false
      if (fromIndex === toIndex) return false

      const newShots = [...storyboard.shots]
      const [moved] = newShots.splice(fromIndex, 1)
      newShots.splice(toIndex, 0, moved)

      const reindexed = newShots.map((s, i) => ({ ...s, index: i }))

      addChange(
        'reorderShots',
        `镜头重排：第${fromIndex + 1}镜 → 第${toIndex + 1}镜`,
        { fromIndex, toIndex, shotId: moved.id },
        moved.id,
      )

      onStoryboardChange({ ...storyboard, shots: reindexed })
      return true
    },
    [storyboard, directorMode.baselineStoryboard, addChange, onStoryboardChange],
  )

  const modifyShotContent = useCallback(
    (shotId: string, newContent: string) => {
      if (!storyboard || !directorMode.baselineStoryboard) return false

      const style =
        !storyboard.directorStyle || storyboard.directorStyle === 'none'
          ? null
          : getDirectorStyleByType(storyboard.directorStyle)

      const emotion = findEmotionByKeyword(newContent, undefined, false, style)
      const shotSize = recommendShotSize(newContent, undefined, false, style)
      const colorScheme = recommendColorScheme(emotion.type, undefined, false, style)
      const cameraMove = recommendCameraMove(newContent, emotion.type, undefined, false, style)

      const newShots = storyboard.shots.map((s) =>
        s.id === shotId
          ? {
              ...s,
              content: newContent,
              emotion: emotion.type,
              emotionLabel: emotion.label,
              shotSize: shotSize.type,
              shotSizeLabel: shotSize.label,
              colorScheme: colorScheme.type,
              colorSchemeLabel: colorScheme.label,
              cameraMove: cameraMove.type,
              cameraMoveLabel: cameraMove.label,
            }
          : s,
      )

      addChange(
        'modifyShotContent',
        `修改镜头内容`,
        { oldContent: storyboard.shots.find((s) => s.id === shotId)?.content, newContent },
        shotId,
      )

      onStoryboardChange({ ...storyboard, shots: newShots })
      return true
    },
    [storyboard, directorMode.baselineStoryboard, addChange, onStoryboardChange],
  )

  const createSnapshot = useCallback(
    (name?: string, note?: string) => {
      if (!storyboard) return null

      const snapshot: DirectorSnapshot = {
        id: generateId(),
        name: name || `快照 ${directorMode.snapshots.length + 1}`,
        timestamp: Date.now(),
        storyboard: JSON.parse(JSON.stringify(storyboard)),
        changes: [...directorMode.changes],
        note,
      }

      setDirectorMode((prev) => ({
        ...prev,
        snapshots: [...prev.snapshots, snapshot],
        activeSnapshotId: snapshot.id,
      }))

      return snapshot
    },
    [storyboard, directorMode.changes, directorMode.snapshots.length],
  )

  const restoreSnapshot = useCallback(
    (snapshotId: string) => {
      const snapshot = directorMode.snapshots.find((s) => s.id === snapshotId)
      if (!snapshot) return false

      onStoryboardChange(JSON.parse(JSON.stringify(snapshot.storyboard)))
      setDirectorMode((prev) => ({
        ...prev,
        activeSnapshotId: snapshotId,
        changes: [...snapshot.changes],
      }))

      return true
    },
    [directorMode.snapshots, onStoryboardChange],
  )

  const deleteSnapshot = useCallback((snapshotId: string) => {
    setDirectorMode((prev) => ({
      ...prev,
      snapshots: prev.snapshots.filter((s) => s.id !== snapshotId),
      activeSnapshotId: prev.activeSnapshotId === snapshotId ? null : prev.activeSnapshotId,
    }))
  }, [])

  const revertToBaseline = useCallback(() => {
    if (!directorMode.baselineStoryboard) return false

    onStoryboardChange(JSON.parse(JSON.stringify(directorMode.baselineStoryboard)))
    setDirectorMode((prev) => ({
      ...prev,
      changes: [],
      analysis: null,
      activeSnapshotId: null,
    }))

    return true
  }, [directorMode.baselineStoryboard, onStoryboardChange])

  const allCharacters = useMemo(() => {
    if (!storyboard) return []
    const charSet = new Set<string>()
    storyboard.shots.forEach((shot) => {
      extractCharacters(shot.content).forEach((c) => charSet.add(c))
    })
    return Array.from(charSet)
  }, [storyboard])

  const allScenes = useMemo(() => {
    if (!storyboard) return []
    const sceneSet = new Set<string>()
    storyboard.shots.forEach((shot) => {
      const scene = extractScene(shot.content)
      if (scene) sceneSet.add(scene)
    })
    return Array.from(sceneSet)
  }, [storyboard])

  const getShotDialogues = useCallback((shotId: string) => {
    if (!storyboard) return []
    const shot = storyboard.shots.find((s) => s.id === shotId)
    if (!shot) return []
    return extractDialogue(shot.content)
  }, [storyboard])

  return {
    directorMode,
    toggleDirectorMode,
    removeCharacter,
    replaceScene,
    modifyDialogue,
    reorderShots,
    modifyShotContent,
    runAnalysis,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,
    revertToBaseline,
    allCharacters,
    allScenes,
    getShotDialogues,
  }
}
