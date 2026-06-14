import type { Shot, ActorStateSystemState } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import { SHOT_SIZES } from '@/data/shotSizes'
import { getColorSchemeByType } from '@/data/colorSchemes'
import { CAMERA_MOVES } from '@/data/cameraMoves'
import {
  getCharacterStateAtShot,
  getEmotionLabel,
  getEmotionColor,
} from '@/services/characterState'

interface ShotDetailProps {
  shot: Shot
  index: number
  onRegenerate: () => void
  actorState: ActorStateSystemState | null
  allShots: Shot[]
}

export function ShotDetail({ shot, index, onRegenerate, actorState, allShots }: ShotDetailProps) {
  const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
  const shotSize = SHOT_SIZES.find((s) => s.type === shot.shotSize)
  const colorScheme = getColorSchemeByType(shot.colorScheme)
  const cameraMove = CAMERA_MOVES.find((c) => c.type === shot.cameraMove)

  const charactersInShot = actorState
    ? actorState.characters.filter((c) => shot.content.includes(c.name)).map((char) => ({
        character: char,
        state: getCharacterStateAtShot(char, shot.id, allShots),
        stateChange: actorState.stateChanges.find(
          (sc) => sc.characterId === char.id && sc.shotId === shot.id,
        ),
      }))
    : []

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

        {charactersInShot.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm">🎭</span>
              <span className="text-sm text-gray-300 font-medium">角色状态（自动联动）</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-film-gold/10 text-film-gold border border-film-gold/20">
                状态将自动延续到后续镜头
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {charactersInShot.map(({ character, state, stateChange }) => (
                <div
                  key={character.id}
                  className="bg-white/5 rounded-xl p-4 border border-white/10"
                >
                  <div className="flex items-center gap-3 mb-3 pb-2 border-b border-white/5">
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-black"
                      style={{ backgroundColor: character.color }}
                    >
                      {character.name[0]}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-white flex items-center gap-2">
                        {character.name}
                        {stateChange && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-film-gold/20 text-film-gold">
                            本镜头有变化
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-start gap-1.5">
                      <span className="text-gray-500 flex-shrink-0">👕</span>
                      <span className="text-gray-300">{state.clothing}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-gray-500 flex-shrink-0">🩹</span>
                      <span className={state.injury !== '无' ? 'text-red-400' : 'text-gray-300'}>
                        {state.injury}
                      </span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-gray-500 flex-shrink-0">🎂</span>
                      <span className="text-gray-300">{state.age}岁</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-gray-500 flex-shrink-0">💭</span>
                      <span style={{ color: getEmotionColor(state.emotion) }}>
                        {getEmotionLabel(state.emotion)}
                      </span>
                    </div>
                    <div className="col-span-2 flex items-start gap-1.5">
                      <span className="text-gray-500 flex-shrink-0">🎒</span>
                      <div className="flex flex-wrap gap-1">
                        {state.props.length > 0 ? (
                          state.props.map((p, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded bg-film-gold/10 text-film-gold text-[10px]"
                            >
                              {p}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-500">无道具</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {stateChange && (
                    <div className="mt-3 pt-2 border-t border-white/5">
                      <p className="text-[10px] text-film-gold">
                        🔄 {stateChange.changeDescription}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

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
