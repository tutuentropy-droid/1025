import type { Shot } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import { getColorSchemeByType } from '@/data/colorSchemes'

interface ShotCardProps {
  shot: Shot
  index: number
  onClick: () => void
  isExpanded: boolean
  isActive?: boolean
}

export function ShotCard({ shot, index, onClick, isExpanded, isActive }: ShotCardProps) {
  const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
  const colorScheme = getColorSchemeByType(shot.colorScheme)

  return (
    <div
      onClick={onClick}
      className={`group relative bg-white/5 backdrop-blur-lg border transition-all cursor-pointer overflow-hidden animate-slide-up opacity-0 ${
        isExpanded
          ? 'border-film-gold/50 shadow-xl shadow-film-gold/10 scale-[1.02]'
          : isActive
          ? 'border-film-gold/40 ring-2 ring-film-gold/30 shadow-lg shadow-film-gold/10'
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

      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-film-gold/20 text-film-gold font-bold text-sm">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span
              className="px-2.5 py-1 rounded-full text-xs font-medium"
              style={{ backgroundColor: `${emotion?.color}20`, color: emotion?.color }}
            >
              {shot.emotionLabel}
            </span>
          </div>
          <span className="text-xs text-gray-500">{shot.shotSizeLabel}</span>
        </div>

        <p className="text-gray-200 text-sm leading-relaxed line-clamp-3 mb-4">
          {shot.content}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {colorScheme.colors.slice(0, 4).map((color, i) => (
              <span
                key={i}
                className="w-4 h-4 rounded-full border border-white/20"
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
          <span className="text-xs text-film-gold/70 group-hover:text-film-gold transition-colors">
            {isExpanded ? '点击收起 ▲' : '点击查看详情 ▼'}
          </span>
        </div>
      </div>
    </div>
  )
}
