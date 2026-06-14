import { useMemo, useState } from 'react'
import type { Shot, CharacterState, ActorStateSystemState } from '@/types'
import {
  getCharacterStateAtShot,
  getEmotionLabel,
  getEmotionColor,
} from '@/services/characterState'

interface CharacterTimelineProps {
  shots: Shot[]
  actorState: ActorStateSystemState
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

interface TimelineEntry {
  shotId: string
  shotIndex: number
  content: string
  state: CharacterState
  hasChange: boolean
  changeDescription?: string
}

export function CharacterTimeline({
  shots,
  actorState,
  activeShotId,
  onActiveShotChange,
}: CharacterTimelineProps) {
  const [selectedCharId, setSelectedCharId] = useState<string | null>(
    actorState.characters.length > 0 ? actorState.characters[0].id : null,
  )

  const selectedChar = useMemo(
    () => actorState.characters.find((c) => c.id === selectedCharId) ?? null,
    [actorState.characters, selectedCharId],
  )

  const timeline = useMemo(() => {
    if (!selectedChar) return []

    const entries: TimelineEntry[] = []
    for (const shot of shots) {
      if (!shot.content.includes(selectedChar.name)) continue

      const state = getCharacterStateAtShot(selectedChar, shot.id, shots)
      const change = actorState.stateChanges.find(
        (sc) => sc.characterId === selectedChar.id && sc.shotId === shot.id,
      )

      entries.push({
        shotId: shot.id,
        shotIndex: shot.index,
        content: shot.content,
        state,
        hasChange: !!change,
        changeDescription: change?.changeDescription,
      })
    }
    return entries
  }, [selectedChar, shots, actorState.stateChanges])

  const emotionProgression = useMemo(() => {
    if (!selectedChar || timeline.length === 0) return []

    const emotionValues: Record<string, number> = {
      calm: 50, happy: 80, sad: 25, angry: 15, fearful: 20,
      anxious: 30, determined: 75, confused: 40, desperate: 10, relieved: 65,
    }

    return timeline.map((entry) => ({
      shotIndex: entry.shotIndex,
      value: emotionValues[entry.state.emotion] ?? 50,
      emotion: entry.state.emotion,
    }))
  }, [selectedChar, timeline])

  const chartWidth = 700
  const chartHeight = 160
  const chartPadding = { top: 20, right: 20, bottom: 30, left: 40 }

  const chartData = useMemo(() => {
    if (emotionProgression.length === 0) return null

    const innerW = chartWidth - chartPadding.left - chartPadding.right
    const innerH = chartHeight - chartPadding.top - chartPadding.bottom
    const n = emotionProgression.length

    const points = emotionProgression.map((ep, i) => ({
      x: chartPadding.left + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW),
      y: chartPadding.top + innerH - (ep.value / 100) * innerH,
      ...ep,
    }))

    const linePath = `M ${points.map((p) => `${p.x} ${p.y}`).join(' L ')}`
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartPadding.top + innerH} L ${points[0].x} ${chartPadding.top + innerH} Z`

    return { points, linePath, areaPath }
  }, [emotionProgression])

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 border-b border-white/5">
        <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
          <span>📈</span>
          角色成长轨迹
        </h3>
      </div>

      <div className="p-5">
        {actorState.characters.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-sm">暂无角色数据</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              {actorState.characters.map((char) => (
                <button
                  key={char.id}
                  onClick={() => setSelectedCharId(char.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    selectedCharId === char.id
                      ? 'bg-film-gold/20 text-film-gold border-film-gold/30'
                      : 'bg-white/5 text-gray-300 border-white/10 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: char.color }}
                  />
                  {char.name}
                </button>
              ))}
            </div>

            {selectedChar && chartData && (
              <div className="mb-4">
                <h4 className="text-xs text-gray-400 mb-2">情绪变化曲线</h4>
                <div className="overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="w-full min-w-[500px]"
                    style={{ height: chartHeight }}
                  >
                    <defs>
                      <linearGradient id="emotionAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={selectedChar.color} stopOpacity="0.3" />
                        <stop offset="100%" stopColor={selectedChar.color} stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {[25, 50, 75].map((val) => {
                      const y = chartPadding.top + chartHeight - chartPadding.top - chartPadding.bottom - ((val / 100) * (chartHeight - chartPadding.top - chartPadding.bottom))
                      return (
                        <line
                          key={val}
                          x1={chartPadding.left}
                          y1={y}
                          x2={chartWidth - chartPadding.right}
                          y2={y}
                          stroke="rgba(255,255,255,0.05)"
                          strokeDasharray="4 4"
                        />
                      )
                    })}

                    <path d={chartData.areaPath} fill="url(#emotionAreaGrad)" />
                    <path
                      d={chartData.linePath}
                      fill="none"
                      stroke={selectedChar.color}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {chartData.points.map((point, i) => {
                      const isActive = activeShotId === timeline[i]?.shotId
                      return (
                        <g
                          key={i}
                          style={{ cursor: 'pointer' }}
                          onClick={() => onActiveShotChange(timeline[i]?.shotId ?? null)}
                        >
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r={isActive ? 6 : 4}
                            fill={getEmotionColor(point.emotion)}
                            stroke={isActive ? '#fff' : 'rgba(255,255,255,0.5)'}
                            strokeWidth={isActive ? 2 : 1}
                            style={{ transition: 'r 0.15s ease' }}
                          />
                          <text
                            x={point.x}
                            y={chartHeight - 10}
                            fill={isActive ? '#fbbf24' : 'rgba(255,255,255,0.3)'}
                            fontSize="9"
                            textAnchor="middle"
                          >
                            #{point.shotIndex + 1}
                          </text>
                        </g>
                      )
                    })}
                  </svg>
                </div>
              </div>
            )}

            {selectedChar && (
              <div>
                <h4 className="text-xs text-gray-400 mb-2">状态变化时间线</h4>
                <div className="relative pl-6">
                  <div className="absolute left-2.5 top-0 bottom-0 w-px bg-white/10" />

                  {timeline.length === 0 ? (
                    <p className="text-gray-500 text-xs py-4">该角色未在任何镜头中出场</p>
                  ) : (
                    <div className="space-y-3">
                      {timeline.map((entry) => {
                        const isActive = activeShotId === entry.shotId
                        return (
                          <div
                            key={entry.shotId}
                            className={`relative cursor-pointer transition-all ${
                              isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100'
                            }`}
                            onClick={() => onActiveShotChange(entry.shotId)}
                          >
                            <div
                              className="absolute -left-[13px] top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center"
                              style={{
                                backgroundColor: entry.hasChange ? selectedChar!.color : '#1e1b4b',
                                borderColor: selectedChar!.color,
                              }}
                            >
                              {entry.hasChange && (
                                <span className="text-[7px] text-black font-bold">✓</span>
                              )}
                            </div>

                            <div className={`rounded-lg p-3 border transition-all ${
                              isActive
                                ? 'bg-white/10 border-white/20'
                                : 'bg-white/5 border-white/5 hover:border-white/15'
                            }`}>
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <span className="text-xs font-medium text-film-gold">
                                  镜头 #{entry.shotIndex + 1}
                                </span>
                                <span
                                  className="text-[10px] px-1.5 py-0.5 rounded-full"
                                  style={{
                                    backgroundColor: `${getEmotionColor(entry.state.emotion)}20`,
                                    color: getEmotionColor(entry.state.emotion),
                                  }}
                                >
                                  {getEmotionLabel(entry.state.emotion)}
                                </span>
                                {entry.state.injury !== '无' && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400">
                                    {entry.state.injury}
                                  </span>
                                )}
                                {entry.state.props.length > 0 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-film-gold/10 text-film-gold">
                                    🎒 {entry.state.props.length}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-gray-300 line-clamp-2">
                                {entry.content}
                              </p>

                              {entry.hasChange && entry.changeDescription && (
                                <div className="mt-2 pt-2 border-t border-white/5">
                                  <p className="text-[10px] text-film-gold">
                                    🔄 {entry.changeDescription}
                                  </p>
                                </div>
                              )}

                              <div className="mt-2 flex flex-wrap gap-1.5">
                                <span className="text-[10px] text-gray-500">👕 {entry.state.clothing}</span>
                                <span className="text-[10px] text-gray-600">|</span>
                                <span className="text-[10px] text-gray-500">🎂 {entry.state.age}岁</span>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
