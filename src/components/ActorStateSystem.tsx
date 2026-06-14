import type { Shot, ActorStateSystemState } from '@/types'

interface ActorStateSystemProps {
  shots: Shot[]
  actorState: ActorStateSystemState
  onChange: (state: ActorStateSystemState) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

export function ActorStateSystem({
  shots: _shots,
  actorState,
  onChange: _onChange,
  activeShotId: _activeShotId,
  onActiveShotChange: _onActiveShotChange,
}: ActorStateSystemProps) {
  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">演员状态系统</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h4 className="text-sm font-medium text-gray-300 mb-2">角色列表</h4>
          {actorState.characters.length === 0 ? (
            <p className="text-xs text-gray-500">暂无角色数据</p>
          ) : (
            <div className="space-y-2">
              {actorState.characters.map((char) => (
                <div
                  key={char.id}
                  className="flex items-center gap-3 p-2 bg-white/5 rounded-lg"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-black"
                    style={{ backgroundColor: char.color }}
                  >
                    {char.name[0]}
                  </div>
                  <span className="text-sm text-white">{char.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <h4 className="text-sm font-medium text-gray-300 mb-2">状态变化记录</h4>
          {actorState.stateChanges.length === 0 ? (
            <p className="text-xs text-gray-500">暂无状态变化</p>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {actorState.stateChanges.slice(0, 10).map((change) => (
                <div
                  key={`${change.shotId}-${change.characterId}`}
                  className="text-xs text-gray-400 p-1.5 bg-white/5 rounded"
                >
                  第{change.shotIndex + 1}镜: {change.changeDescription}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
