import { useState } from 'react'
import type { Storyboard, DirectorChangeAction } from '@/types'

type TabType = 'character' | 'scene' | 'dialogue' | 'reorder'

interface DirectorModePanelProps {
  isActive: boolean
  storyboard: Storyboard | null
  changes: DirectorChangeAction[]
  characters: string[]
  scenes: string[]
  onToggle: () => void
  onRemoveCharacter: (name: string) => boolean
  onReplaceScene: (oldScene: string, newScene: string) => boolean
  onModifyDialogue: (shotId: string, oldDialogue: string, newDialogue: string) => boolean
  onReorderShots: (fromIndex: number, toIndex: number) => boolean
  onRunAnalysis: () => void
  getShotDialogues: (shotId: string) => string[]
  activeShotId: string | null
  onShotSelect: (shotId: string) => void
}

const changeTypeIcons: Record<string, string> = {
  removeCharacter: '👤',
  replaceScene: '🏞️',
  modifyDialogue: '💬',
  reorderShots: '🔀',
  modifyShotContent: '✏️',
  modifyEmotion: '💭',
  modifyShotSize: '📐',
}

export function DirectorModePanel({
  isActive,
  storyboard,
  changes,
  characters,
  scenes,
  onToggle,
  onRemoveCharacter,
  onReplaceScene,
  onModifyDialogue,
  onReorderShots,
  onRunAnalysis,
  getShotDialogues,
  activeShotId,
  onShotSelect,
}: DirectorModePanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('character')
  const [newSceneName, setNewSceneName] = useState('')
  const [selectedOldScene, setSelectedOldScene] = useState('')
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null)
  const [selectedDialogue, setSelectedDialogue] = useState('')
  const [newDialogue, setNewDialogue] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [confirmRemoveChar, setConfirmRemoveChar] = useState<string | null>(null)

  const handleRemoveCharacter = (name: string) => {
    if (confirmRemoveChar === name) {
      onRemoveCharacter(name)
      setConfirmRemoveChar(null)
    } else {
      setConfirmRemoveChar(name)
    }
  }

  const handleReplaceScene = () => {
    if (!selectedOldScene || !newSceneName.trim()) return
    onReplaceScene(selectedOldScene, newSceneName.trim())
    setNewSceneName('')
    setSelectedOldScene('')
  }

  const handleModifyDialogue = () => {
    if (!selectedShotId || !selectedDialogue || !newDialogue.trim()) return
    onModifyDialogue(selectedShotId, selectedDialogue, newDialogue.trim())
    setSelectedDialogue('')
    setNewDialogue('')
  }

  const handleDragStart = (index: number) => {
    setDragIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return
  }

  const handleDrop = (toIndex: number) => {
    if (dragIndex === null || dragIndex === toIndex) return
    onReorderShots(dragIndex, toIndex)
    setDragIndex(null)
  }

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }

  if (!isActive) {
    return (
      <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5">
        <div className="text-center">
          <div className="text-4xl mb-3">🎬</div>
          <h3 className="text-lg font-semibold text-white mb-2">导演临场改戏模式</h3>
          <p className="text-sm text-gray-400 mb-4">
            模拟真实拍摄现场，随时删减角色、更换场景、修改对白或重排镜头
          </p>
          <button
            onClick={onToggle}
            disabled={!storyboard}
            className={`px-6 py-2.5 rounded-xl font-medium text-sm transition-all flex items-center gap-2 mx-auto ${
              storyboard
                ? 'bg-film-gold text-film-indigo hover:bg-film-gold/90'
                : 'bg-white/10 text-gray-600 cursor-not-allowed'
            }`}
          >
            <span>🎬</span>
            开启导演模式
          </button>
          {!storyboard && (
            <p className="text-xs text-gray-600 mt-2">请先生成分镜脚本</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-film-gold/30 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/10 bg-gradient-to-r from-film-gold/10 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-film-gold/20 flex items-center justify-center text-xl">
              🎬
            </span>
            <div>
              <h3 className="text-base font-semibold text-white">导演临场改戏模式</h3>
              <p className="text-xs text-film-gold/80">已记录 {changes.length} 处改动</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onRunAnalysis}
              className="px-3 py-1.5 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 text-xs font-medium rounded-lg border border-orange-500/30 transition-all flex items-center gap-1.5"
            >
              <span>🔍</span>
              分析影响
            </button>
            <button
              onClick={onToggle}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-gray-300 text-xs rounded-lg border border-white/10 transition-all"
            >
              退出
            </button>
          </div>
        </div>
      </div>

      <div className="flex border-b border-white/10">
        {([
          { k: 'character', label: '删减角色', icon: '👤' },
          { k: 'scene', label: '更换场景', icon: '🏞️' },
          { k: 'dialogue', label: '修改对白', icon: '💬' },
          { k: 'reorder', label: '重排镜头', icon: '🔀' },
        ] as const).map((tab) => (
          <button
            key={tab.k}
            onClick={() => setActiveTab(tab.k)}
            className={`flex-1 py-3 text-xs font-medium transition-all flex items-center justify-center gap-1.5 border-b-2 ${
              activeTab === tab.k
                ? 'text-film-gold border-film-gold bg-film-gold/5'
                : 'text-gray-500 border-transparent hover:text-gray-300 hover:bg-white/5'
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-4 max-h-80 overflow-y-auto">
        {activeTab === 'character' && (
          <div className="space-y-3">
            <div className="text-xs text-gray-400 mb-2">
              当前识别到 {characters.length} 个角色
            </div>
            {characters.length === 0 ? (
              <div className="text-center py-6 text-gray-600">
                <p className="text-lg mb-1">👤</p>
                <p className="text-xs">未识别到角色</p>
              </div>
            ) : (
              characters.map((char) => (
                <div
                  key={char}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-film-gold/20 flex items-center justify-center text-sm font-bold text-film-gold">
                      {char[0]}
                    </div>
                    <span className="text-sm text-white font-medium">{char}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveCharacter(char)}
                    className={`text-xs px-2.5 py-1 rounded-md transition-all ${
                      confirmRemoveChar === char
                        ? 'bg-red-500 text-white'
                        : 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30'
                    }`}
                  >
                    {confirmRemoveChar === char ? '确认删除?' : '删减'}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'scene' && (
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-2 block">选择要更换的场景</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {scenes.length === 0 ? (
                  <span className="text-xs text-gray-600">未识别到场景关键词</span>
                ) : (
                  scenes.map((scene) => (
                    <button
                      key={scene}
                      onClick={() => setSelectedOldScene(scene)}
                      className={`px-3 py-1.5 text-xs rounded-lg transition-all ${
                        selectedOldScene === scene
                          ? 'bg-film-gold/20 text-film-gold border border-film-gold/40'
                          : 'bg-white/5 text-gray-300 border border-white/10 hover:border-white/20'
                      }`}
                    >
                      {scene}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-400 mb-2 block">新场景名称</label>
              <input
                type="text"
                value={newSceneName}
                onChange={(e) => setNewSceneName(e.target.value)}
                placeholder="例如：咖啡馆、山顶、雨中..."
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-film-gold/50"
              />
            </div>

            <button
              onClick={handleReplaceScene}
              disabled={!selectedOldScene || !newSceneName.trim()}
              className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all ${
                selectedOldScene && newSceneName.trim()
                  ? 'bg-film-gold text-film-indigo hover:bg-film-gold/90'
                  : 'bg-white/10 text-gray-600 cursor-not-allowed'
              }`}
            >
              更换场景
            </button>
          </div>
        )}

        {activeTab === 'dialogue' && (
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 mb-2 block">选择镜头</label>
              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                {storyboard?.shots.map((shot) => {
                  const dialogues = getShotDialogues(shot.id)
                  if (dialogues.length === 0) return null
                  return (
                    <button
                      key={shot.id}
                      onClick={() => {
                        setSelectedShotId(shot.id)
                        setSelectedDialogue('')
                        onShotSelect(shot.id)
                      }}
                      className={`w-full text-left p-2 rounded-lg text-xs transition-all ${
                        selectedShotId === shot.id
                          ? 'bg-film-gold/10 border border-film-gold/30'
                          : 'bg-white/5 border border-transparent hover:border-white/10'
                      }`}
                    >
                      <span className="text-gray-400 mr-2">第{shot.index + 1}镜</span>
                      <span className="text-gray-300 line-clamp-1">{shot.content}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {selectedShotId && getShotDialogues(selectedShotId).length > 0 && (
              <div>
                <label className="text-xs text-gray-400 mb-2 block">选择对白</label>
                <div className="space-y-1.5">
                  {getShotDialogues(selectedShotId).map((dialogue, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setSelectedDialogue(dialogue)
                        setNewDialogue(dialogue)
                      }}
                      className={`w-full text-left p-2 rounded-lg text-xs transition-all ${
                        selectedDialogue === dialogue
                          ? 'bg-film-gold/10 border border-film-gold/30 text-film-gold'
                          : 'bg-white/5 border border-transparent hover:border-white/10 text-gray-300'
                      }`}
                    >
                      「{dialogue}」
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedDialogue && (
              <div>
                <label className="text-xs text-gray-400 mb-2 block">修改为</label>
                <textarea
                  value={newDialogue}
                  onChange={(e) => setNewDialogue(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-film-gold/50 resize-none"
                />
                <button
                  onClick={handleModifyDialogue}
                  disabled={!newDialogue.trim()}
                  className={`w-full mt-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    newDialogue.trim()
                      ? 'bg-film-gold text-film-indigo hover:bg-film-gold/90'
                      : 'bg-white/10 text-gray-600 cursor-not-allowed'
                  }`}
                >
                  修改对白
                </button>
              </div>
            )}

            {!selectedShotId && (
              <div className="text-center py-4 text-gray-600">
                <p className="text-lg mb-1">💬</p>
                <p className="text-xs">请先选择包含对白的镜头</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reorder' && (
          <div className="space-y-2">
            <p className="text-xs text-gray-400 mb-2">拖拽调整镜头顺序</p>
            {storyboard?.shots.map((shot, index) => (
              <div
                key={shot.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={() => handleDrop(index)}
                onDragEnd={() => setDragIndex(null)}
                onClick={() => {
                  onShotSelect(shot.id)
                }}
                className={`flex items-center gap-3 p-2.5 rounded-xl cursor-move transition-all border ${
                  dragIndex === index
                    ? 'opacity-50 bg-film-gold/10 border-film-gold/40'
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                } ${activeShotId === shot.id ? 'border-film-gold/50' : ''}`}
              >
                <span className="text-gray-600 text-sm">⋮⋮</span>
                <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                  {index + 1}
                </span>
                <span className="text-xs text-gray-300 truncate flex-1">{shot.content}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {changes.length > 0 && (
        <div className="p-4 border-t border-white/10">
          <div className="text-xs text-gray-500 mb-2 flex items-center justify-between">
            <span>最近改动</span>
            <span className="text-film-gold">{changes.length} 处</span>
          </div>
          <div className="space-y-1.5 max-h-24 overflow-y-auto">
            {[...changes].reverse().slice(0, 5).map((change) => (
              <div
                key={change.id}
                className="flex items-center gap-2 text-xs p-1.5 bg-white/5 rounded"
              >
                <span>{changeTypeIcons[change.type] || '📝'}</span>
                <span className="text-gray-400 text-[10px] flex-shrink-0">
                  {formatTime(change.timestamp)}
                </span>
                <span className="text-gray-300 truncate">{change.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
