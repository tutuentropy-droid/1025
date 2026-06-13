import type { Shot } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import { SHOT_SIZES } from '@/data/shotSizes'
import { getColorSchemeByType } from '@/data/colorSchemes'
import { CAMERA_MOVES } from '@/data/cameraMoves'

interface ShotDetailProps {
  shot: Shot
  index: number
  onRegenerate: () => void
  onDelete?: () => void
}

export function ShotDetail({ shot, index, onRegenerate, onDelete }: ShotDetailProps) {
  const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
  const shotSize = SHOT_SIZES.find((s) => s.type === shot.shotSize)
  const colorScheme = getColorSchemeByType(shot.colorScheme)
  const cameraMove = CAMERA_MOVES.find((c) => c.type === shot.cameraMove)

  const infoBlocks = [
    {
      icon: '💭',
      label: '情绪标签',
      value: emotion?.label ?? shot.emotionLabel,
      desc: emotion?.description ?? '',
      color: emotion?.color ?? '#f59e0b',
      subValue: `强度: ${shot.emotionIntensity}%`,
    },
    {
      icon: '🎯',
      label: '镜头远近',
      value: shotSize?.label ?? shot.shotSizeLabel,
      desc: shotSize?.description ?? '',
      color: '#60a5fa',
      subValue: `时长: ${shot.duration} 秒`,
    },
    {
      icon: '🎨',
      label: '色调建议',
      value: colorScheme?.label ?? shot.colorSchemeLabel,
      desc: colorScheme?.description ?? '',
      color: '#a78bfa',
      swatches: colorScheme?.colors,
    },
    {
      icon: '🎥',
      label: '运镜建议',
      value: cameraMove?.label ?? shot.cameraMoveLabel,
      desc: cameraMove?.description ?? '',
      color: '#34d399',
    },
  ]

  return (
    <div className="col-span-full bg-white/5 backdrop-blur-lg border border-film-gold/30 rounded-2xl overflow-hidden animate-fade-in">
      <div
        className="h-2"
        style={{
          background: `linear-gradient(90deg, ${colorScheme?.colors.join(', ') ?? '#f59e0b'})`,
        }}
      />

      <div className="p-6 md:p-8">
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-film-gold/20 text-film-gold font-bold text-xl">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div>
              <h3 className="text-xl font-serif font-semibold text-white mb-1">镜头 {index + 1}</h3>
              <p className="text-sm text-gray-400">
                详细创作建议 · 时长 {shot.duration}s · 情绪 {shot.emotionIntensity}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRegenerate}
              className="px-4 py-2 bg-white/10 hover:bg-film-gold/20 text-sm rounded-lg border border-white/10 hover:border-film-gold/40 transition-all flex items-center gap-2 text-gray-300 hover:text-film-gold"
            >
              <span>🔄</span>
              重新生成此镜头
            </button>
            {onDelete && (
              <button
                onClick={() => {
                  if (window.confirm('确定要删除这个镜头吗？此操作可通过撤销恢复。')) {
                    onDelete()
                  }
                }}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-sm rounded-lg border border-red-500/20 hover:border-red-500/40 transition-all flex items-center gap-2 text-red-300 hover:text-red-200"
              >
                <span>🗑️</span>
                删除此镜头
              </button>
            )}
          </div>
        </div>

        <div className="bg-film-indigo/40 rounded-xl p-5 mb-6 border border-white/5">
          <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">📝 镜头内容</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className="px-2 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: `${emotion?.color}20`, color: emotion?.color }}
              >
                {shot.emotionLabel} {shot.emotionIntensity}%
              </span>
              <span className="text-white/50 bg-white/5 px-2 py-0.5 rounded">
                ⏱ {shot.duration} 秒
              </span>
            </div>
          </div>
          <p className="text-gray-100 text-lg leading-relaxed font-sans">
            {shot.content}
          </p>

          <div className="mt-4 flex gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>情绪强度</span>
                <span style={{ color: emotion?.color }}>{shot.emotionIntensity}%</span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${shot.emotionIntensity}%`,
                    background: `linear-gradient(90deg, ${emotion?.color ?? '#f59e0b'}, #ef4444)`,
                    boxShadow: `0 0 8px ${emotion?.color ?? '#f59e0b'}60`,
                  }}
                />
              </div>
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>镜头时长</span>
                <span className="text-film-gold">{shot.duration} 秒</span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-film-gold/70 to-film-gold"
                  style={{
                    width: `${Math.min((shot.duration / 30) * 100, 100)}%`,
                    boxShadow: '0 0 8px rgba(251,191,36,0.3)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {infoBlocks.map((block, i) => (
            <div
              key={i}
              className="bg-white/5 rounded-xl p-4 border border-white/5 hover:border-white/15 transition-all"
            >
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">{block.icon}</span>
                <div className="flex-1">
                  <div className="text-xs text-gray-500">{block.label}</div>
                  <div className="text-lg font-semibold" style={{ color: block.color }}>
                    {block.value}
                  </div>
                  {block.subValue && (
                    <div className="text-xs text-gray-400 mt-0.5">{block.subValue}</div>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed">{block.desc}</p>

              {block.swatches && (
                <div className="flex gap-2 mt-3">
                  {block.swatches.map((c, ci) => (
                    <div key={ci} className="flex flex-col items-center gap-1">
                      <span
                        className="w-8 h-8 rounded-lg border border-white/20 shadow-inner"
                        style={{ backgroundColor: c }}
                      />
                      <span className="text-[10px] text-gray-500 font-mono">{c}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
