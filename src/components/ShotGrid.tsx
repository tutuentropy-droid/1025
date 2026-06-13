import { ShotCard } from './ShotCard'
import { ShotDetail } from './ShotDetail'
import type { Shot, Storyboard } from '@/types'

interface ShotGridProps {
  storyboard: Storyboard | null
  expandedShotId: string | null
  onToggleShot: (id: string) => void
  onRegenerateShot: (id: string) => void
  activeShotId?: string | null
  onActiveShotChange?: (id: string | null) => void
  onDeleteShot?: (id: string) => void
}

export function ShotGrid({
  storyboard,
  expandedShotId,
  onToggleShot,
  onRegenerateShot,
  activeShotId,
  onActiveShotChange,
  onDeleteShot,
}: ShotGridProps) {
  if (!storyboard || storyboard.shots.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center animate-fade-in">
        <div className="text-6xl mb-6">🎞️</div>
        <h3 className="text-xl font-medium text-gray-300 mb-3">等待你的故事</h3>
        <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
          在上方输入框中粘贴或输入剧情描述，点击「生成分镜」按钮，
          系统将自动为你拆解成可视化的分镜方案
        </p>
      </div>
    )
  }

  const totalDuration = storyboard.shots.reduce((s, sh) => s + sh.duration, 0)
  const avgIntensity = Math.round(
    storyboard.shots.reduce((s, sh) => s + sh.emotionIntensity, 0) / storyboard.shots.length,
  )

  return (
    <section className="max-w-6xl mx-auto px-6 pb-28">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h2 className="text-lg font-serif font-medium text-white flex items-center gap-2">
          <span>🎬</span>
          分镜方案{' '}
          <span className="text-film-gold">
            ({storyboard.shots.length} 个镜头 · {Math.floor(totalDuration / 60)}:
            {String(totalDuration % 60).padStart(2, '0')} · 平均情绪 {avgIntensity}%)
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {storyboard.shots.map((shot: Shot, index: number) => (
          <ShotCard
            key={shot.id}
            shot={shot}
            index={index}
            onClick={() => {
              onToggleShot(shot.id)
              onActiveShotChange?.(activeShotId === shot.id ? null : shot.id)
            }}
            isExpanded={expandedShotId === shot.id}
            isActive={activeShotId === shot.id}
            onDelete={() => onDeleteShot?.(shot.id)}
          />
        ))}

        {expandedShotId &&
          (() => {
            const expandedIndex = storyboard.shots.findIndex((s) => s.id === expandedShotId)
            if (expandedIndex === -1) return null
            const expanded = storyboard.shots[expandedIndex]
            return (
              <ShotDetail
                key={`detail-${expandedShotId}`}
                shot={expanded}
                index={expandedIndex}
                onRegenerate={() => onRegenerateShot(expandedShotId)}
                onDelete={() => onDeleteShot?.(expandedShotId)}
              />
            )
          })()}
      </div>
    </section>
  )
}
