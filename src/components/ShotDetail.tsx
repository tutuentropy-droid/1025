import type { Shot } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import { SHOT_SIZES } from '@/data/shotSizes'
import { getColorSchemeByType } from '@/data/colorSchemes'
import { CAMERA_MOVES } from '@/data/cameraMoves'

interface ShotDetailProps {
  shot: Shot
  index: number
  onRegenerate: () => void
}

export function ShotDetail({ shot, index, onRegenerate }: ShotDetailProps) {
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
    },
    {
      icon: '🎯',
      label: '镜头远近',
      value: shotSize?.label ?? shot.shotSizeLabel,
      desc: shotSize?.description ?? '',
      color: '#60a5fa',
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
              <p className="text-sm text-gray-400">详细创作建议</p>
            </div>
          </div>

          <button
            onClick={onRegenerate}
            className="px-4 py-2 bg-white/10 hover:bg-film-gold/20 text-sm rounded-lg border border-white/10 hover:border-film-gold/40 transition-all flex items-center gap-2 text-gray-300 hover:text-film-gold"
          >
            <span>🔄</span>
            重新生成此镜头
          </button>
        </div>

        <div className="bg-film-indigo/40 rounded-xl p-5 mb-6 border border-white/5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm text-gray-400">📝 镜头内容</span>
          </div>
          <p className="text-gray-100 text-lg leading-relaxed font-sans">
            {shot.content}
          </p>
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
                  <div
                    className="text-lg font-semibold"
                    style={{ color: block.color }}
                  >
                    {block.value}
                  </div>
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
