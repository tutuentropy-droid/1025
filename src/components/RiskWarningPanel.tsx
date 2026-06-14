import type { DirectorChangeAnalysis, ImpactedShot, ImpactSeverity } from '@/types'

interface RiskWarningPanelProps {
  analysis: DirectorChangeAnalysis
  onShotClick?: (shotId: string) => void
}

const severityConfig: Record<ImpactSeverity, { label: string; color: string; bg: string; border: string }> = {
  low: { label: '低风险', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30' },
  medium: { label: '中等风险', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  high: { label: '较高风险', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
  critical: { label: '极高风险', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
}

const changeTypeLabels: Record<string, string> = {
  removeCharacter: '删减角色',
  replaceScene: '更换场景',
  modifyDialogue: '修改对白',
  reorderShots: '重排镜头',
  modifyShotContent: '修改内容',
  modifyEmotion: '调整情绪',
  modifyShotSize: '调整景别',
}

export function RiskWarningPanel({ analysis, onShotClick }: RiskWarningPanelProps) {
  const severity = severityConfig[analysis.overallRisk]
  const criticalShots = analysis.impactedShots.filter((s) => s.severity === 'critical')
  const highShots = analysis.impactedShots.filter((s) => s.severity === 'high')
  const mediumShots = analysis.impactedShots.filter((s) => s.severity === 'medium')
  const lowShots = analysis.impactedShots.filter((s) => s.severity === 'low')

  const formatTime = (ts: number) => {
    const d = new Date(ts)
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <span>⚠️</span>
            风险评估面板
          </h3>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${severity.bg} ${severity.color} ${severity.border} border`}>
            {severity.label}
          </span>
        </div>
        <p className="text-sm text-gray-400">{analysis.summary}</p>
      </div>

      <div className="p-5 border-b border-white/10">
        <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
          <span>📝</span>
          本次改动记录
        </h4>
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {analysis.changes.map((change) => (
            <div
              key={change.id}
              className="flex items-start gap-3 text-xs bg-white/5 rounded-lg p-2.5 border border-white/5"
            >
              <span className="px-1.5 py-0.5 rounded bg-film-gold/20 text-film-gold font-medium flex-shrink-0">
                {changeTypeLabels[change.type] || change.type}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-gray-300 truncate">{change.description}</p>
                <p className="text-gray-600 mt-0.5">{formatTime(change.timestamp)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {analysis.continuityWarnings.length > 0 && (
        <div className="p-5 border-b border-white/10 bg-yellow-500/5">
          <h4 className="text-sm font-medium text-yellow-400 mb-2 flex items-center gap-2">
            <span>🔔</span>
            连续性警告
          </h4>
          <ul className="space-y-1.5">
            {analysis.continuityWarnings.map((warning, i) => (
              <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                <span className="text-yellow-500 flex-shrink-0 mt-0.5">•</span>
                <span>{warning}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.suggestedAdjustments.length > 0 && (
        <div className="p-5 border-b border-white/10">
          <h4 className="text-sm font-medium text-blue-400 mb-2 flex items-center gap-2">
            <span>💡</span>
            调整建议
          </h4>
          <ul className="space-y-1.5">
            {analysis.suggestedAdjustments.map((suggestion, i) => (
              <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                <span className="text-blue-400 flex-shrink-0 mt-0.5">→</span>
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-medium text-gray-300 flex items-center gap-2">
            <span>🎯</span>
            受影响镜头
          </h4>
          <div className="flex items-center gap-2 text-xs">
            {criticalShots.length > 0 && (
              <span className="text-red-400">高危 {criticalShots.length}</span>
            )}
            {highShots.length > 0 && (
              <span className="text-orange-400">较高 {highShots.length}</span>
            )}
            {mediumShots.length > 0 && (
              <span className="text-yellow-400">中等 {mediumShots.length}</span>
            )}
            {lowShots.length > 0 && (
              <span className="text-green-400">低危 {lowShots.length}</span>
            )}
          </div>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {analysis.impactedShots.map((shot) => (
            <ImpactedShotCard
              key={shot.shotId}
              shot={shot}
              onClick={() => onShotClick?.(shot.shotId)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function ImpactedShotCard({ shot, onClick }: { shot: ImpactedShot; onClick?: () => void }) {
  const config = severityConfig[shot.severity]

  return (
    <div
      onClick={onClick}
      className={`p-3 rounded-xl border cursor-pointer transition-all hover:border-white/30 hover:bg-white/5 ${config.border} ${config.bg}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white">
            {shot.shotIndex + 1}
          </span>
          <span className="text-sm font-medium text-white">第 {shot.shotIndex + 1} 镜</span>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full ${config.bg} ${config.color} border ${config.border}`}>
          {config.label}
        </span>
      </div>

      <ul className="space-y-1 mb-2">
        {shot.reasons.map((reason, i) => (
          <li key={i} className="text-xs text-gray-400 flex items-start gap-1.5">
            <span className="text-gray-600 flex-shrink-0 mt-0.5">•</span>
            <span>{reason}</span>
          </li>
        ))}
      </ul>

      {shot.suggestion && (
        <p className="text-xs text-film-gold/80 bg-film-gold/5 rounded px-2 py-1.5 border border-film-gold/20">
          💡 {shot.suggestion}
        </p>
      )}
    </div>
  )
}
