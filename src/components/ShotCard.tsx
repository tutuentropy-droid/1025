import { useState } from 'react'
import type { Shot } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import { getColorSchemeByType } from '@/data/colorSchemes'

interface ShotCardProps {
  shot: Shot
  index: number
  onClick: () => void
  isExpanded: boolean
  isActive?: boolean
  onDelete?: () => void
}

export function ShotCard({ shot, index, onClick, isExpanded, isActive, onDelete }: ShotCardProps) {
  const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
  const colorScheme = getColorSchemeByType(shot.colorScheme)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (showDeleteConfirm) {
      onDelete?.()
      setShowDeleteConfirm(false)
    } else {
      setShowDeleteConfirm(true)
      setTimeout(() => setShowDeleteConfirm(false), 2500)
    }
  }

  return (
    <div
      onClick={onClick}
      className={`group relative bg-white/5 backdrop-blur-lg border transition-all cursor-pointer overflow-hidden animate-slide-up opacity-0 ${
        isActive
          ? 'border-film-gold shadow-xl shadow-film-gold/15 scale-[1.01]'
          : isExpanded
            ? 'border-film-gold/50 shadow-xl shadow-film-gold/10 scale-[1.02]'
            : 'border-white/10 hover:border-white/30 hover:shadow-lg hover:-translate-y-1'
      } rounded-2xl`}
      style={{ animationDelay: `${index * 0.08}s` }}
    >
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{
          background: `linear-gradient(90deg, ${colorScheme.colors.join(', ')})`,
        }}
      />

      <div className="absolute top-3 right-3 z-10 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleDeleteClick}
          className={`w-7 h-7 rounded-lg text-xs transition-all flex items-center justify-center border ${
            showDeleteConfirm
              ? 'bg-red-500/40 text-red-200 border-red-500/60 animate-pulse'
              : 'bg-black/30 hover:bg-red-500/30 text-white/60 hover:text-red-300 border-white/10 hover:border-red-500/40'
          }`}
          title={showDeleteConfirm ? '再次点击确认删除' : '删除镜头'}
        >
          {showDeleteConfirm ? '确认?' : '✕'}
        </button>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm transition-all ${
                isActive ? 'bg-film-gold text-film-indigo scale-110' : 'bg-film-gold/20 text-film-gold'
              }`}
            >
              {String(index + 1).padStart(2, '0')}
            </span>
            <span
              className="px-2.5 py-1 rounded-full text-xs font-medium"
              style={{ backgroundColor: `${emotion?.color}20`, color: emotion?.color }}
            >
              {shot.emotionLabel}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-xs text-gray-500">{shot.shotSizeLabel}</span>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="text-white/50 bg-white/5 px-1.5 py-0.5 rounded">⏱ {shot.duration}s</span>
              <span
                className="px-1.5 py-0.5 rounded font-semibold"
                style={{
                  backgroundColor: `${emotion?.color}15`,
                  color: emotion?.color,
                }}
              >
                {shot.emotionIntensity}%
              </span>
            </div>
          </div>
        </div>

        <p className="text-gray-200 text-sm leading-relaxed line-clamp-3 mb-4">
          {shot.content}
        </p>

        <div className="w-full bg-white/5 rounded-full h-1.5 mb-3 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${shot.emotionIntensity}%`,
              background: `linear-gradient(90deg, ${emotion?.color ?? '#f59e0b'}, #ef4444)`,
              boxShadow: `0 0 6px ${emotion?.color ?? '#f59e0b'}60`,
            }}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {colorScheme.colors.slice(0, 4).map((color, i) => (
              <span
                key={i}
                className="w-4 h-4 rounded-full border border-white/20 transition-transform hover:scale-110"
                style={{ backgroundColor: color }}
              />
            ))}
            <span className="text-xs text-gray-500 ml-1 self-center">{shot.colorSchemeLabel}</span>
          </div>

          <span className="text-xs text-gray-500 flex items-center gap-1">
            <span>🎥</span>
            {shot.cameraMoveLabel}
          </span>
        </div>

        <div className="mt-3 pt-3 border-t border-white/5 text-center">
          <span
            className={`text-xs transition-colors ${
              isExpanded ? 'text-film-gold' : 'text-film-gold/70 group-hover:text-film-gold'
            }`}
          >
            {isExpanded ? '点击收起 ▲' : '点击查看详情 ▼'}
          </span>
        </div>
      </div>
    </div>
  )
}
