import type {
  Shot,
  Storyboard,
  DirectorChangeAction,
  ImpactedShot,
  ImpactSeverity,
  DirectorChangeAnalysis,
  DirectorChangeType,
} from '@/types'
import { generateId } from '@/utils/textUtils'
import { findEmotionByKeyword } from '@/data/emotions'
import { recommendShotSize } from '@/data/shotSizes'
import { recommendColorScheme } from '@/data/colorSchemes'
import { recommendCameraMove } from '@/data/cameraMoves'
import { getDirectorStyleByType } from '@/data/directorStyles'

const SCENE_KEYWORDS = ['房间', '街道', '公园', '办公室', '学校', '医院', '家里', '公司', '餐厅', '酒吧', '郊外', '海边', '山上', '夜晚', '白天', '雨中', '雪天']

function extractCharacters(content: string): string[] {
  const matches = content.match(/[\u4e00-\u9fa5]{2,4}(?=说|道|喊|叫|问|答|笑|哭)/g)
  const directNames = content.match(/([\u4e00-\u9fa5]{2,3})[:：]/g)
  const found = new Set<string>()
  if (matches) matches.forEach((m) => found.add(m))
  if (directNames) directNames.forEach((m) => found.add(m.replace(/[:：]/, '')))
  return Array.from(found)
}

function extractScene(content: string): string | null {
  for (const kw of SCENE_KEYWORDS) {
    if (content.includes(kw)) return kw
  }
  return null
}

function extractDialogue(content: string): string[] {
  const matches = content.match(/[""「『]([^""」』]+)[""」』]/g)
  if (matches) {
    return matches.map((m) => m.replace(/[""「『」』]/g, ''))
  }
  return []
}

function getSeverityByCount(count: number): ImpactSeverity {
  if (count === 0) return 'low'
  if (count <= 2) return 'medium'
  if (count <= 5) return 'high'
  return 'critical'
}

export function analyzeDirectorChanges(
  originalStoryboard: Storyboard,
  modifiedStoryboard: Storyboard,
  changes: DirectorChangeAction[],
): DirectorChangeAnalysis {
  const impactedShots: ImpactedShot[] = []
  const continuityWarnings: string[] = []
  const suggestedAdjustments: string[] = []

  const originalShotsMap = new Map(originalStoryboard.shots.map((s) => [s.id, s]))
  const modifiedShotsMap = new Map(modifiedStoryboard.shots.map((s) => [s.id, s]))

  const changedShotIds = new Set(changes.filter((c) => c.shotId).map((c) => c.shotId!))

  const removedChars = changes
    .filter((c) => c.type === 'removeCharacter')
    .map((c) => c.metadata.characterName as string)
  const changedScenes = changes.filter((c) => c.type === 'replaceScene')
  const dialogueChanges = changes.filter((c) => c.type === 'modifyDialogue')
  const reordered = changes.filter((c) => c.type === 'reorderShots')

  modifiedStoryboard.shots.forEach((shot, idx) => {
    const original = originalShotsMap.get(shot.id)
    if (!original) {
      impactedShots.push({
        shotId: shot.id,
        shotIndex: idx,
        reasons: ['新增镜头，需确认是否符合叙事逻辑'],
        severity: 'medium',
        suggestion: '检查新增镜头与前后镜头的衔接是否自然',
      })
      return
    }

    const reasons: string[] = []
    let severity: ImpactSeverity = 'low'

    if (changedShotIds.has(shot.id)) {
      if (original.content !== shot.content) {
        reasons.push('镜头内容已修改')
        severity = 'medium'
      }
      if (original.emotion !== shot.emotion) {
        reasons.push('情绪基调已变更')
        severity = severity === 'low' ? 'medium' : severity
      }
      if (original.shotSize !== shot.shotSize) {
        reasons.push('镜头景别已调整')
      }
    }

    if (removedChars.length > 0) {
      const foundChars = extractCharacters(shot.content)
      const hitChars = foundChars.filter((c) => removedChars.includes(c))
      if (hitChars.length > 0) {
        reasons.push(`镜头中仍包含已删除角色：${hitChars.join('、')}`)
        severity = 'high'
      }
    }

    if (changedScenes.length > 0 && !changedShotIds.has(shot.id)) {
      const shotScene = extractScene(shot.content)
      for (const sc of changedScenes) {
        if (sc.metadata.oldScene === shotScene || sc.metadata.newScene === shotScene) {
          reasons.push(`场景已从「${sc.metadata.oldScene}」改为「${sc.metadata.newScene}」，本镜头场景可能需要同步更新`)
          severity = severity === 'low' ? 'medium' : severity
          break
        }
      }
    }

    if (reordered.length > 0 && original.index !== shot.index) {
      reasons.push(`镜头顺序已变更：原第 ${original.index + 1} 镜 → 现第 ${shot.index + 1} 镜`)
      severity = severity === 'low' ? 'medium' : severity
    }

    if (idx > 0) {
      const prevShot = modifiedStoryboard.shots[idx - 1]
      const prevOriginal = originalShotsMap.get(prevShot.id)
      if (prevOriginal) {
        const prevEmotion = prevShot.emotion
        const currEmotion = shot.emotion
        const emotionJump = getEmotionJumpDistance(prevEmotion, currEmotion)
        if (emotionJump > 2) {
          reasons.push(`与前一镜头情绪跳跃过大（${getEmotionLabel(prevEmotion)} → ${getEmotionLabel(currEmotion)}）`)
          severity = severity === 'low' ? 'medium' : severity
          continuityWarnings.push(`第 ${idx + 1} 镜与第 ${idx} 镜情绪过渡不自然`)
        }
      }
    }

    if (dialogueChanges.length > 0) {
      const currentDialogues = extractDialogue(shot.content)
      for (const dc of dialogueChanges) {
        if (dc.shotId !== shot.id && currentDialogues.includes(dc.metadata.oldDialogue as string)) {
          reasons.push(`对白「${dc.metadata.oldDialogue}」已在其他镜头修改，此处可能需要同步`)
          severity = severity === 'low' ? 'medium' : 'high'
        }
      }
    }

    if (reasons.length > 0) {
      impactedShots.push({
        shotId: shot.id,
        shotIndex: idx,
        reasons,
        severity,
        suggestion: generateAdjustmentSuggestion(shot, reasons, severity),
      })
    }
  })

  originalStoryboard.shots.forEach((shot) => {
    if (!modifiedShotsMap.has(shot.id)) {
      impactedShots.push({
        shotId: shot.id,
        shotIndex: shot.index,
        reasons: ['该镜头已被删除'],
        severity: 'high',
        suggestion: '确认后续镜头是否仍引用此镜头中的信息或角色状态',
      })
    }
  })

  if (impactedShots.length > 3) {
    continuityWarnings.push(`共有 ${impactedShots.length} 个镜头受到影响，建议整体复核`)
  }

  if (removedChars.length > 0) {
    suggestedAdjustments.push(`已删除角色 ${removedChars.join('、')}，建议检查所有相关镜头的对白和动作`)
  }

  if (reordered.length > 0) {
    suggestedAdjustments.push('镜头顺序已调整，建议重新检查叙事连贯性和情绪曲线')
  }

  const criticalCount = impactedShots.filter((s) => s.severity === 'critical').length
  const highCount = impactedShots.filter((s) => s.severity === 'high').length
  const overallRisk = criticalCount > 0 ? 'critical' : highCount > 2 ? 'high' : getSeverityByCount(impactedShots.length)

  const summary = generateSummary(changes, impactedShots, overallRisk)

  return {
    changes,
    impactedShots,
    overallRisk,
    summary,
    suggestedAdjustments,
    continuityWarnings,
  }
}

function getEmotionJumpDistance(a: string, b: string): number {
  const emotionGroups: Record<string, number> = {
    joy: 1, peace: 1, love: 1, hope: 1,
    surprise: 2, mystery: 2,
    sadness: 3, fear: 3,
    anger: 4, tension: 4,
  }
  const ga = emotionGroups[a] ?? 2
  const gb = emotionGroups[b] ?? 2
  return Math.abs(ga - gb)
}

function getEmotionLabel(type: string): string {
  const labels: Record<string, string> = {
    joy: '喜悦', sadness: '悲伤', anger: '愤怒', fear: '恐惧',
    tension: '紧张', peace: '平静', love: '爱意', surprise: '惊讶',
    mystery: '神秘', hope: '希望',
  }
  return labels[type] ?? type
}

function generateAdjustmentSuggestion(
  _shot: Shot,
  reasons: string[],
  severity: ImpactSeverity,
): string {
  if (severity === 'critical') {
    return '建议立即调整，该镜头改动可能严重影响叙事连贯性'
  }
  if (severity === 'high') {
    return '建议优先调整，检查相关对白、动作和情绪是否一致'
  }
  if (reasons.some((r) => r.includes('角色'))) {
    return '建议替换或删除该镜头中涉及已删角色的内容'
  }
  if (reasons.some((r) => r.includes('场景'))) {
    return '建议同步更新该镜头的场景描述'
  }
  if (reasons.some((r) => r.includes('情绪'))) {
    return '建议考虑增加过渡镜头或调整情绪强度'
  }
  return '建议复核该镜头的改动是否符合整体叙事'
}

function generateSummary(
  changes: DirectorChangeAction[],
  impactedShots: ImpactedShot[],
  risk: ImpactSeverity,
): string {
  const changeCounts: Record<DirectorChangeType, number> = {
    removeCharacter: 0,
    replaceScene: 0,
    modifyDialogue: 0,
    reorderShots: 0,
    modifyShotContent: 0,
    modifyEmotion: 0,
    modifyShotSize: 0,
  }
  changes.forEach((c) => { changeCounts[c.type]++ })

  const parts: string[] = []
  if (changeCounts.removeCharacter > 0) parts.push(`删减${changeCounts.removeCharacter}个角色`)
  if (changeCounts.replaceScene > 0) parts.push(`更换${changeCounts.replaceScene}处场景`)
  if (changeCounts.modifyDialogue > 0) parts.push(`修改${changeCounts.modifyDialogue}段对白`)
  if (changeCounts.reorderShots > 0) parts.push(`重排${changeCounts.reorderShots}组镜头`)
  if (changeCounts.modifyShotContent > 0) parts.push(`修改${changeCounts.modifyShotContent}个镜头内容`)
  if (changeCounts.modifyEmotion > 0) parts.push(`调整${changeCounts.modifyEmotion}处情绪`)
  if (changeCounts.modifyShotSize > 0) parts.push(`调整${changeCounts.modifyShotSize}处景别`)

  const riskLabels: Record<ImpactSeverity, string> = {
    low: '低风险',
    medium: '中等风险',
    high: '较高风险',
    critical: '极高风险',
  }

  return `本次改动：${parts.join('、') || '无具体改动'}。共影响${impactedShots.length}个镜头，整体风险评估：${riskLabels[risk]}。`
}

export function readjustShotsAfterChange(
  storyboard: Storyboard,
  changedShotIds: string[],
): Storyboard {
  const style =
    !storyboard.directorStyle || storyboard.directorStyle === 'none'
      ? null
      : getDirectorStyleByType(storyboard.directorStyle)

  const shots = storyboard.shots.map((shot, idx) => {
    const isChanged = changedShotIds.includes(shot.id)
    if (!isChanged) return { ...shot, index: idx }

    const emotion = findEmotionByKeyword(shot.content, undefined, false, style)
    const shotSize = recommendShotSize(shot.content, undefined, false, style)
    const colorScheme = recommendColorScheme(emotion.type, undefined, false, style)
    const cameraMove = recommendCameraMove(shot.content, emotion.type, undefined, false, style)

    return {
      ...shot,
      index: idx,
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

export function createChangeAction(
  type: DirectorChangeType,
  description: string,
  metadata: Record<string, any> = {},
  shotId?: string,
): DirectorChangeAction {
  return {
    id: generateId(),
    type,
    shotId,
    timestamp: Date.now(),
    description,
    metadata,
  }
}

export { extractCharacters, extractScene, extractDialogue }
