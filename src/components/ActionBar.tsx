import type { Storyboard } from '@/types'
import { downloadStoryboard } from '@/services/exportService'
import { getDirectorStyleByType } from '@/data/directorStyles'

interface ActionBarProps {
  storyboard: Storyboard | null
  onRegenerateAll: () => void
  onClear: () => void
  canUndo?: boolean
  canRedo?: boolean
  onUndo?: () => void
  onRedo?: () => void
}

export function ActionBar({
  storyboard,
  onRegenerateAll,
  onClear,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: ActionBarProps) {
  if (!storyboard || storyboard.shots.length === 0) return null

  const handleExport = (format: 'md' | 'json') => {
    downloadStoryboard(storyboard, format)
  }

  const currentStyle = storyboard.directorStyle
    ? getDirectorStyleByType(storyboard.directorStyle)
    : null

  const totalDuration = storyboard.shots.reduce((s, sh) => s + sh.duration, 0)

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-film-indigo/80 backdrop-blur-xl border-t border-white/10">
      <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎞️</span>
          <div>
            <div className="text-sm font-medium text-white">
              已生成 <span className="text-film-gold">{storyboard.shots.length}</span> 个镜头 ·{' '}
              <span className="text-film-gold">
                {Math.floor(totalDuration / 60)}:{String(totalDuration % 60).padStart(2, '0')}
              </span>
            </div>
            <div className="text-xs text-gray-400 flex items-center gap-2">
              <span>{new Date(storyboard.createdAt).toLocaleTimeString()}</span>
              {currentStyle && currentStyle.type !== 'none' && (
                <>
                  <span className="text-white/20">|</span>
                  <span className="text-film-gold flex items-center gap-1">
                    <span>{currentStyle.icon}</span>
                    {currentStyle.label}风格
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(onUndo || onRedo) && (
            <>
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`px-3 py-2 text-sm rounded-lg border transition-all flex items-center gap-1.5 ${
                  canUndo
                    ? 'bg-white/10 hover:bg-film-gold/20 border-white/10 hover:border-film-gold/40 text-gray-200 hover:text-film-gold'
                    : 'bg-white/5 border-white/5 text-gray-600 cursor-not-allowed'
                }`}
                title="撤销 (Ctrl/Cmd+Z)"
              >
                <span>↩️</span>
                撤销
              </button>

              <button
                onClick={onRedo}
                disabled={!canRedo}
                className={`px-3 py-2 text-sm rounded-lg border transition-all flex items-center gap-1.5 ${
                  canRedo
                    ? 'bg-white/10 hover:bg-film-gold/20 border-white/10 hover:border-film-gold/40 text-gray-200 hover:text-film-gold'
                    : 'bg-white/5 border-white/5 text-gray-600 cursor-not-allowed'
                }`}
                title="重做 (Ctrl/Cmd+Shift+Z)"
              >
                <span>↪️</span>
                重做
              </button>

              <div className="w-px h-6 bg-white/10 mx-1" />
            </>
          )}

          <button
            onClick={onRegenerateAll}
            className="px-4 py-2 text-sm rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 border border-white/10 hover:border-white/20 transition-all flex items-center gap-2"
          >
            <span>🔄</span>
            重新生成
          </button>

          <button
            onClick={() => handleExport('md')}
            className="px-4 py-2 text-sm rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 border border-white/10 hover:border-white/20 transition-all flex items-center gap-2"
          >
            <span>📄</span>
            导出 Markdown
          </button>

          <button
            onClick={() => handleExport('json')}
            className="px-4 py-2 text-sm rounded-lg bg-white/10 hover:bg-white/15 text-gray-200 border border-white/10 hover:border-white/20 transition-all flex items-center gap-2"
          >
            <span>📋</span>
            导出 JSON
          </button>

          <button
            onClick={onClear}
            className="px-4 py-2 text-sm rounded-lg bg-film-danger/20 hover:bg-film-danger/30 text-red-300 border border-film-danger/30 hover:border-film-danger/50 transition-all flex items-center gap-2"
          >
            <span>🗑️</span>
            清空
          </button>
        </div>
      </div>
    </div>
  )
}
