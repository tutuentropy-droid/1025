import { useState, useMemo } from 'react'
import type { Shot, ActorStateSystemState } from '@/types'
import { CharacterStatePanel } from './CharacterStatePanel'
import { CharacterTimeline } from './CharacterTimeline'
import { CharacterRelationshipGraph } from './CharacterRelationshipGraph'

interface ActorStateSystemProps {
  shots: Shot[]
  actorState: ActorStateSystemState
  onChange: (state: ActorStateSystemState) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

type SubView = 'state' | 'timeline' | 'relationship'

export function ActorStateSystem({
  shots,
  actorState,
  onChange,
  activeShotId,
  onActiveShotChange,
}: ActorStateSystemProps) {
  const [subView, setSubView] = useState<SubView>('state')

  const stats = useMemo(() => {
    const charCount = actorState.characters.length
    const changeCount = actorState.stateChanges.length
    const relCount = actorState.relationships.length
    const injuredChars = actorState.characters.filter((c) => {
      const hasChange = actorState.stateChanges.find(
        (sc) => sc.characterId === c.id && sc.newState.injury !== '无',
      )
      return !!hasChange
    }).length

    return { charCount, changeCount, relCount, injuredChars }
  }, [actorState, shots])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-serif font-semibold text-white flex items-center gap-2">
            <span>🎭</span>
            演员状态联动系统
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300 border border-white/10">
              {stats.charCount} 角色
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-film-gold/10 text-film-gold border border-film-gold/20">
              {stats.changeCount} 状态变更
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {stats.relCount} 关系
            </span>
            {stats.injuredChars > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
                {stats.injuredChars} 受伤
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 border border-white/10">
          {([
            { k: 'state' as SubView, label: '🎭 状态面板' },
            { k: 'timeline' as SubView, label: '📈 成长轨迹' },
            { k: 'relationship' as SubView, label: '🕸️ 关系图' },
          ]).map((opt) => (
            <button
              key={opt.k}
              onClick={() => setSubView(opt.k)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                subView === opt.k
                  ? 'bg-film-gold/20 text-film-gold border border-film-gold/30'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-4 mb-2">
        <p className="text-[11px] text-gray-400 leading-relaxed">
          💡 系统会自动从镜头文本中识别角色、追踪状态变化并维护关系。角色受伤后，后续镜头将自动保持伤势一致性。点击"编辑状态"可手动调整，变更将联动传播到后续镜头。
        </p>
      </div>

      {subView === 'state' && (
        <CharacterStatePanel
          shots={shots}
          actorState={actorState}
          onChange={onChange}
          activeShotId={activeShotId}
          onActiveShotChange={onActiveShotChange}
        />
      )}

      {subView === 'timeline' && (
        <CharacterTimeline
          shots={shots}
          actorState={actorState}
          activeShotId={activeShotId}
          onActiveShotChange={onActiveShotChange}
        />
      )}

      {subView === 'relationship' && (
        <CharacterRelationshipGraph
          shots={shots}
          actorState={actorState}
          activeShotId={activeShotId}
          onActiveShotChange={onActiveShotChange}
        />
      )}
    </div>
  )
}
