import { useState, useMemo, useEffect } from 'react'
import type { Shot, CharacterState, CharacterEmotionType, ActorStateSystemState } from '@/types'
import {
  getCharacterStateAtShot,
  getEmotionLabel,
  getEmotionColor,
  updateCharacterState,
} from '@/services/characterState'

interface CharacterStatePanelProps {
  shots: Shot[]
  actorState: ActorStateSystemState
  onChange: (state: ActorStateSystemState) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

const EMOTION_OPTIONS: CharacterEmotionType[] = [
  'calm', 'happy', 'sad', 'angry', 'fearful',
  'anxious', 'determined', 'confused', 'desperate', 'relieved',
]

export function CharacterStatePanel({
  shots,
  actorState,
  onChange,
  activeShotId,
  onActiveShotChange,
}: CharacterStatePanelProps) {
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null)
  const [editingShotId, setEditingShotId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<CharacterState | null>(null)
  const [internalShotId, setInternalShotId] = useState<string | null>(shots.length > 0 ? shots[0].id : null)

  useEffect(() => {
    if (actorState.characters.length > 0 && !selectedCharId) {
      setSelectedCharId(actorState.characters[0].id)
    }
  }, [actorState.characters, selectedCharId])

  useEffect(() => {
    if (shots.length > 0 && !internalShotId && !activeShotId) {
      setInternalShotId(shots[0].id)
    }
  }, [shots, internalShotId, activeShotId])

  const currentActiveShotId = activeShotId ?? internalShotId

  const activeShot = useMemo(
    () => shots.find((s) => s.id === currentActiveShotId),
    [shots, currentActiveShotId],
  )

  const charactersInActiveShot = useMemo(() => {
    if (!activeShot) return []
    return actorState.characters.filter((c) => activeShot.content.includes(c.name))
  }, [activeShot, actorState.characters])

  const selectedChar = useMemo(
    () => actorState.characters.find((c) => c.id === selectedCharId) ?? null,
    [actorState.characters, selectedCharId],
  )

  const currentState = useMemo(() => {
    if (!selectedChar || !activeShot) return null
    return getCharacterStateAtShot(selectedChar, activeShot.id, shots)
  }, [selectedChar, activeShot, shots])

  const stateChangesForChar = useMemo(() => {
    if (!selectedCharId) return []
    return actorState.stateChanges.filter((sc) => sc.characterId === selectedCharId)
  }, [actorState.stateChanges, selectedCharId])

  const handleShotSelect = (shotId: string) => {
    setInternalShotId(shotId)
    if (onActiveShotChange) {
      onActiveShotChange(shotId)
    }
    setEditingShotId(null)
    setEditDraft(null)
  }

  const handleStartEdit = () => {
    if (!currentState) return
    setEditDraft({ ...currentState })
    setEditingShotId(currentActiveShotId)
  }

  const handleCancelEdit = () => {
    setEditDraft(null)
    setEditingShotId(null)
  }

  const handleSaveEdit = () => {
    if (!editDraft || !selectedChar || !activeShot) return
    const desc: string[] = []
    if (editDraft.clothing !== currentState?.clothing) desc.push(`服装变为${editDraft.clothing}`)
    if (editDraft.injury !== currentState?.injury) desc.push(`伤势变为${editDraft.injury}`)
    if (editDraft.emotion !== currentState?.emotion) desc.push(`情绪变为${getEmotionLabel(editDraft.emotion)}`)
    if (editDraft.age !== currentState?.age) desc.push(`年龄变为${editDraft.age}`)

    const newProps = editDraft.props.filter((p) => !currentState?.props.includes(p))
    const removedProps = currentState?.props.filter((p) => !editDraft.props.includes(p)) ?? []
    if (newProps.length > 0) desc.push(`获得道具: ${newProps.join('、')}`)
    if (removedProps.length > 0) desc.push(`失去道具: ${removedProps.join('、')}`)

    const newState = updateCharacterState(
      actorState,
      selectedChar.id,
      activeShot.id,
      activeShot.index,
      editDraft,
      desc.join('；') || '手动更新状态',
      shots,
    )
    onChange(newState)
    setEditDraft(null)
    setEditingShotId(null)
  }

  const displayState = editingShotId === currentActiveShotId && editDraft ? editDraft : currentState

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 border-b border-white/5">
        <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
          <span>🎭</span>
          角色状态面板
          <span className="text-xs text-film-gold font-normal">
            {actorState.characters.length} 个角色
          </span>
        </h3>
      </div>

      <div className="p-5">
        {actorState.characters.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-sm">暂未识别到角色</p>
            <p className="text-gray-600 text-xs mt-1">生成故事板后，系统将自动从文本中提取角色信息</p>
          </div>
        ) : (
          <div className="flex gap-4">
            <div className="w-64 flex-shrink-0">
              <div className="mb-4">
                <h4 className="text-xs text-gray-400 mb-2 font-medium">选择镜头</h4>
                <div className="relative">
                  <select
                    value={currentActiveShotId ?? ''}
                    onChange={(e) => handleShotSelect(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-film-gold/50 appearance-none pr-8"
                  >
                    {shots.map((shot) => {
                      const charsInShot = actorState.characters.filter((c) =>
                        shot.content.includes(c.name),
                      )
                      return (
                        <option key={shot.id} value={shot.id} className="bg-film-indigo">
                          #{shot.index + 1} {charsInShot.length > 0 ? `[${charsInShot.map((c) => c.name).join('、')}] ` : ''}
                          {shot.content.slice(0, 18)}
                          {shot.content.length > 18 ? '...' : ''}
                        </option>
                      )
                    })}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 text-xs">
                    ▼
                  </div>
                </div>
              </div>

              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-xs text-gray-400 font-medium">角色列表</h4>
                <span className="text-[10px] text-gray-500">
                  共 {actorState.characters.length} 人
                </span>
              </div>
              <div className="space-y-1.5 mb-4">
                {actorState.characters.map((char) => {
                  const appears = activeShot ? activeShot.content.includes(char.name) : false
                  return (
                    <button
                      key={char.id}
                      onClick={() => setSelectedCharId(char.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all text-left ${
                        selectedCharId === char.id
                          ? 'bg-white/10 border border-white/20'
                          : 'hover:bg-white/5 border border-transparent'
                      } ${appears ? '' : 'opacity-50'}`}
                    >
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: char.color }}
                      />
                      <span className="text-white truncate">{char.name}</span>
                      {appears && (
                        <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-film-gold/20 text-film-gold">
                          出场
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {activeShot && (
                <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] text-gray-400">
                      当前镜头 #{activeShot.index + 1}
                    </p>
                    {charactersInActiveShot.length > 0 && (
                      <div className="flex -space-x-1">
                        {charactersInActiveShot.slice(0, 3).map((c) => (
                          <span
                            key={c.id}
                            className="w-4 h-4 rounded-full border border-film-indigo flex items-center justify-center text-[8px] font-bold text-black"
                            style={{ backgroundColor: c.color }}
                          >
                            {c.name[0]}
                          </span>
                        ))}
                        {charactersInActiveShot.length > 3 && (
                          <span className="text-[9px] text-gray-500 ml-1">
                            +{charactersInActiveShot.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-300 mt-1 line-clamp-3">
                    {activeShot.content}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-2">
                    出场: {charactersInActiveShot.length > 0 ? charactersInActiveShot.map((c) => c.name).join('、') : '无'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              {selectedChar && displayState ? (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-black"
                        style={{ backgroundColor: selectedChar.color }}
                      >
                        {selectedChar.name[0]}
                      </span>
                      <div>
                        <h4 className="text-white font-medium">{selectedChar.name}</h4>
                        <p className="text-xs text-gray-400">当前镜头状态</p>
                      </div>
                    </div>

                    {editingShotId !== activeShotId ? (
                      <button
                        onClick={handleStartEdit}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-film-gold/20 border border-white/10 hover:border-film-gold/40 transition-all text-gray-300 hover:text-film-gold flex items-center gap-1.5"
                      >
                        ✏️ 编辑状态
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleCancelEdit}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
                        >
                          取消
                        </button>
                        <button
                          onClick={handleSaveEdit}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-film-gold/20 border border-film-gold/30 text-film-gold hover:bg-film-gold/30 transition-all"
                        >
                          保存并联动
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">👕</span>
                        <span className="text-xs text-gray-500">服装</span>
                      </div>
                      {editingShotId === activeShotId ? (
                        <input
                          type="text"
                          value={editDraft?.clothing ?? ''}
                          onChange={(e) => setEditDraft((prev) => prev ? { ...prev, clothing: e.target.value } : null)}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-film-gold/50"
                        />
                      ) : (
                        <p className="text-sm text-white">{displayState.clothing}</p>
                      )}
                    </div>

                    <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">🩹</span>
                        <span className="text-xs text-gray-500">伤势</span>
                      </div>
                      {editingShotId === activeShotId ? (
                        <input
                          type="text"
                          value={editDraft?.injury ?? ''}
                          onChange={(e) => setEditDraft((prev) => prev ? { ...prev, injury: e.target.value } : null)}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-film-gold/50"
                        />
                      ) : (
                        <p className={`text-sm ${displayState.injury !== '无' ? 'text-red-400' : 'text-white'}`}>
                          {displayState.injury}
                        </p>
                      )}
                    </div>

                    <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">🎂</span>
                        <span className="text-xs text-gray-500">年龄</span>
                      </div>
                      {editingShotId === activeShotId ? (
                        <input
                          type="number"
                          value={editDraft?.age ?? 25}
                          onChange={(e) => setEditDraft((prev) => prev ? { ...prev, age: parseInt(e.target.value) || 0 } : null)}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-film-gold/50"
                        />
                      ) : (
                        <p className="text-sm text-white">{displayState.age} 岁</p>
                      )}
                    </div>

                    <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">💭</span>
                        <span className="text-xs text-gray-500">情绪</span>
                      </div>
                      {editingShotId === activeShotId ? (
                        <select
                          value={editDraft?.emotion ?? 'calm'}
                          onChange={(e) => setEditDraft((prev) => prev ? { ...prev, emotion: e.target.value as CharacterEmotionType } : null)}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-film-gold/50"
                        >
                          {EMOTION_OPTIONS.map((e) => (
                            <option key={e} value={e} className="bg-film-indigo">
                              {getEmotionLabel(e)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="text-sm" style={{ color: getEmotionColor(displayState.emotion) }}>
                          {getEmotionLabel(displayState.emotion)}
                        </p>
                      )}
                    </div>

                    <div className="col-span-2 bg-white/5 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm">🎒</span>
                        <span className="text-xs text-gray-500">道具</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {displayState.props.length > 0 ? (
                          displayState.props.map((prop, i) => {
                            if (editingShotId === activeShotId) {
                              return (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-full text-xs bg-white/10 text-white flex items-center gap-1"
                                >
                                  {prop}
                                  <button
                                    onClick={() => setEditDraft((prev) => prev ? { ...prev, props: prev.props.filter((_, idx) => idx !== i) } : null)}
                                    className="text-gray-400 hover:text-red-400 transition-colors"
                                  >
                                    ×
                                  </button>
                                </span>
                              )
                            }
                            return (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-full text-xs bg-film-gold/10 text-film-gold border border-film-gold/20"
                              >
                                {prop}
                              </span>
                            )
                          })
                        ) : (
                          <span className="text-xs text-gray-500">无道具</span>
                        )}
                        {editingShotId === activeShotId && (
                          <input
                            type="text"
                            placeholder="+ 添加道具"
                            className="px-2 py-0.5 rounded-full text-xs bg-white/5 border border-white/10 text-white w-20 focus:outline-none focus:border-film-gold/50"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                setEditDraft((prev) => prev ? { ...prev, props: [...prev.props, e.currentTarget.value.trim()] } : null)
                                e.currentTarget.value = ''
                              }
                            }}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {stateChangesForChar.length > 0 && (
                    <div className="mt-4">
                      <h5 className="text-xs text-gray-400 mb-2 font-medium">状态变更记录</h5>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {stateChangesForChar.map((change, i) => {
                          const shot = shots.find((s) => s.id === change.shotId)
                          return (
                            <div
                              key={i}
                              className="flex items-start gap-2 px-3 py-2 rounded-lg bg-white/5 text-xs"
                            >
                              <span className="text-film-gold font-medium flex-shrink-0">
                                镜头 #{(shot?.index ?? change.shotIndex) + 1}
                              </span>
                              <span className="text-gray-300">{change.changeDescription}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
                  {selectedChar ? '选择一个镜头查看角色状态' : '选择一个角色查看详情'}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
