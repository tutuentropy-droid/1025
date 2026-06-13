import type { Storyboard, Shot } from '@/types'
import { getColorSchemeByType } from '@/data/colorSchemes'
import { SHOT_SIZES } from '@/data/shotSizes'
import { CAMERA_MOVES } from '@/data/cameraMoves'
import { EMOTIONS } from '@/data/emotions'
import { getDirectorStyleByType } from '@/data/directorStyles'
import { downloadText, exportToJSON } from '@/utils/textUtils'

function formatShotMarkdown(shot: Shot, index: number): string {
  const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
  const shotSize = SHOT_SIZES.find((s) => s.type === shot.shotSize)
  const colorScheme = getColorSchemeByType(shot.colorScheme)
  const cameraMove = CAMERA_MOVES.find((c) => c.type === shot.cameraMove)

  return `### 镜头 ${index}

**镜头内容**：${shot.content}

| 维度 | 建议 | 说明 |
|------|------|------|
| 情绪 | ${emotion?.label ?? shot.emotionLabel} | ${emotion?.description ?? ''} |
| 景别 | ${shotSize?.label ?? shot.shotSizeLabel} | ${shotSize?.description ?? ''} |
| 色调 | ${colorScheme?.label ?? shot.colorSchemeLabel} | ${colorScheme?.description ?? ''} |
| 运镜 | ${cameraMove?.label ?? shot.cameraMoveLabel} | ${cameraMove?.description ?? ''} |

---`
}

export function exportStoryboardMarkdown(storyboard: Storyboard): string {
  const styleLabel = storyboard.directorStyle
    ? getDirectorStyleByType(storyboard.directorStyle).label
    : '无偏好'

  const header = `# 电影分镜方案

> 生成时间：${new Date(storyboard.createdAt).toLocaleString()}
> 导演风格：${styleLabel}

## 原始剧情

${storyboard.originalText}

## 分镜列表

`

  const body = storyboard.shots.map((shot, i) => formatShotMarkdown(shot, i + 1)).join('\n\n')
  return header + body
}

export function downloadStoryboard(storyboard: Storyboard, format: 'json' | 'md' = 'md'): void {
  const timestamp = new Date().toISOString().slice(0, 10)

  if (format === 'json') {
    const content = exportToJSON({
      ...storyboard,
      createdAt: storyboard.createdAt.toISOString(),
    })
    downloadText(content, `分镜方案_${timestamp}.json`)
  } else {
    const content = exportStoryboardMarkdown(storyboard)
    downloadText(content, `分镜方案_${timestamp}.md`)
  }
}
