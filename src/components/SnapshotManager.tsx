import { useState } from 'react'
import type { DirectorSnapshot } from '@/types'

interface SnapshotManagerProps {
  snapshots: DirectorSnapshot[]
  activeSnapshotId: string | null
  onCreateSnapshot: (name?: string, note?: string) => void
  onRestoreSnapshot: (id: string) => void
  onDeleteSnapshot: (id: string) => void
  onRevertToBaseline: () => void
  hasChanges: boolean
}

export function SnapshotManager({
  snapshots,
  activeSnapshotId,
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onRevertToBaseline,
  hasChanges,
}: SnapshotManagerProps) {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [snapshotName, setSnapshotName] = useState('')
  const [snapshotNote, setSnapshotNote] = useState('')

  const handleCreate = () => {
    onCreateSnapshot(snapshotName || undefined, snapshotNote || undefined)
    setSnapshotName('')
    setSnapshotNote('')
    setShowCreateForm(false)
  }

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <span>📸</span>
            版本快照
          </h3>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="px-3 py-1.5 bg-film-gold/20 hover:bg-film-gold/30 text-film-gold text-xs font-medium rounded-lg border border-film-gold/30 transition-all flex items-center gap-1.5"
          >
            <span>+</span>
            创建快照
          </button>
        </div>
        <p className="text-xs text-gray-400">
          保存当前状态，随时可以一键恢复到历史版本
        </p>
      </div>

      {showCreateForm && (
        <div className="p-4 border-b border-white/10 bg-white/5">
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">快照名称</label>
              <input
                type="text"
                value={snapshotName}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="例如：第三稿、演员到位后"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-film-gold/50"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">备注（可选）</label>
              <textarea
                value={snapshotNote}
                onChange={(e) => setSnapshotNote(e.target.value)}
                placeholder="记录这个版本的特点..."
                rows={2}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-film-gold/50 resize-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCreate}
                className="flex-1 px-3 py-2 bg-film-gold text-film-indigo text-xs font-bold rounded-lg hover:bg-film-gold/90 transition-all"
              >
                确认创建
              </button>
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-3 py-2 bg-white/10 text-gray-300 text-xs rounded-lg hover:bg-white/15 transition-all"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 border-b border-white/10">
        <button
          onClick={onRevertToBaseline}
          disabled={!hasChanges}
          className={`w-full py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all border ${
            hasChanges
              ? 'bg-red-500/10 hover:bg-red-500/20 border-red-500/30 text-red-400 hover:text-red-300'
              : 'bg-white/5 border-white/5 text-gray-600 cursor-not-allowed'
          }`}
        >
          <span>↩️</span>
          一键恢复到初始版本
        </button>
      </div>

      <div className="p-4">
        <div className="text-xs text-gray-500 mb-3 flex items-center justify-between">
          <span>历史快照 ({snapshots.length})</span>
          {activeSnapshotId && <span className="text-film-gold">当前已恢复版本</span>}
        </div>

        {snapshots.length === 0 ? (
          <div className="text-center py-6 text-gray-600">
            <p className="text-2xl mb-2">📷</p>
            <p className="text-xs">暂无快照，创建第一个版本快照吧</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {[...snapshots].reverse().map((snapshot) => (
              <div
                key={snapshot.id}
                className={`p-3 rounded-xl border transition-all ${
                  activeSnapshotId === snapshot.id
                    ? 'bg-film-gold/10 border-film-gold/40'
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          activeSnapshotId === snapshot.id ? 'bg-film-gold' : 'bg-gray-600'
                        }`}
                      />
                      <span className="text-sm font-medium text-white truncate">
                        {snapshot.name}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{formatTime(snapshot.timestamp)}</p>
                  </div>
                  <button
                    onClick={() => onDeleteSnapshot(snapshot.id)}
                    className="text-gray-600 hover:text-red-400 text-xs transition-colors ml-2"
                    title="删除快照"
                  >
                    🗑️
                  </button>
                </div>

                {snapshot.note && (
                  <p className="text-xs text-gray-400 mb-2 bg-white/5 rounded px-2 py-1.5 border border-white/5">
                    📝 {snapshot.note}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-600">
                    {snapshot.changes.length} 处改动
                  </span>
                  <button
                    onClick={() => onRestoreSnapshot(snapshot.id)}
                    className={`text-xs px-2.5 py-1 rounded-md transition-all ${
                      activeSnapshotId === snapshot.id
                        ? 'bg-film-gold/30 text-film-gold cursor-default'
                        : 'bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {activeSnapshotId === snapshot.id ? '当前版本' : '恢复此版本'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
