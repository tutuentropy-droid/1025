import { useMemo, useState } from 'react'
import type { Shot } from '@/types'
import { EMOTIONS } from '@/data/emotions'

interface EmotionChartProps {
  shots: Shot[]
  onShotClick?: (shotId: string) => void
  activeShotId?: string | null
}

export function EmotionChart({ shots, onShotClick, activeShotId }: EmotionChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const chartData = useMemo(() => {
    if (shots.length === 0) return null

    const width = 900
    const height = 300
    const padding = { top: 40, right: 30, bottom: 60, left: 50 }
    const innerWidth = width - padding.left - padding.right
    const innerHeight = height - padding.top - padding.bottom

    const totalDuration = shots.reduce((sum, s) => sum + s.duration, 0)
    let cumulativeX = 0

    const points = shots.map((shot, i) => {
      const startTime = cumulativeX
      cumulativeX += shot.duration
      const endTime = cumulativeX
      const midTime = startTime + shot.duration / 2

      const xRatio = totalDuration === 0 ? 0.5 : midTime / totalDuration
      const x = padding.left + xRatio * innerWidth
      const y = padding.top + innerHeight - (shot.emotionIntensity / 100) * innerHeight

      const startXRatio = totalDuration === 0 ? 0 : startTime / totalDuration
      const endXRatio = totalDuration === 0 ? 1 : endTime / totalDuration
      const startX = padding.left + startXRatio * innerWidth
      const endX = padding.left + endXRatio * innerWidth
      const barWidth = Math.max(2, endX - startX)

      return {
        x,
        y,
        shot,
        index: i,
        startTime,
        endTime,
        midTime,
        widthRatio: shot.duration / totalDuration,
        startX,
        endX,
        barWidth,
      }
    })

    const areaPath = points.length >= 2
      ? `M ${points[0].startX} ${padding.top + innerHeight} L ${points.map(p => `${p.x} ${p.y}`).join(' L ')} L ${points[points.length - 1].endX} ${padding.top + innerHeight} Z`
      : points.length === 1
        ? `M ${points[0].startX} ${padding.top + innerHeight} L ${points[0].x} ${points[0].y} L ${points[0].endX} ${padding.top + innerHeight} Z`
        : ''

    const linePath = points.length >= 2
      ? `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`
      : points.length === 1
        ? `M ${points[0].x} ${points[0].y}`
        : ''

    const intensities = shots.map(s => s.emotionIntensity)
    const peakIntensity = Math.max(...intensities)
    const valleyIntensity = Math.min(...intensities)
    const avgIntensity = Math.round(intensities.reduce((a, b) => a + b, 0) / intensities.length)
    const peakIndex = intensities.indexOf(peakIntensity)
    const valleyIndex = intensities.indexOf(valleyIntensity)
    const variance = Math.round(intensities.reduce((sum, val) => sum + Math.pow(val - avgIntensity, 2), 0) / intensities.length)
    const rhythmVariance = Math.min(100, Math.round(Math.sqrt(variance) * 2))

    return {
      width,
      height,
      padding,
      innerWidth,
      innerHeight,
      points,
      areaPath,
      linePath,
      totalDuration,
      peakIntensity,
      valleyIntensity,
      avgIntensity,
      peakIndex,
      valleyIndex,
      rhythmVariance,
    }
  }, [shots])

  if (!chartData || shots.length === 0) {
    return (
      <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6 text-center">
        <div className="text-4xl mb-3">📈</div>
        <p className="text-gray-400 text-sm">生成分镜后显示情绪节奏曲线</p>
      </div>
    )
  }

  const {
    width,
    height,
    padding,
    innerWidth,
    innerHeight,
    points,
    areaPath,
    linePath,
    totalDuration,
    peakIntensity,
    valleyIntensity,
    avgIntensity,
    peakIndex,
    valleyIndex,
    rhythmVariance,
  } = chartData

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${String(s).padStart(2, '0')}`
  }

  const timeTicks = useMemo(() => {
    const ticks: { time: number; major: boolean }[] = []
    const idealCount = 8
    const rawStep = totalDuration / idealCount
    const niceSteps = [1, 2, 5, 10, 15, 30, 60]
    let step = niceSteps[niceSteps.length - 1]
    for (const s of niceSteps) {
      if (s >= rawStep) {
        step = s
        break
      }
    }
    for (let t = 0; t <= totalDuration + step; t += step) {
      ticks.push({ time: t, major: t % (step * 2) === 0 })
    }
    return ticks
  }, [totalDuration])

  const rhythmLabel = rhythmVariance < 20 ? '平缓' : rhythmVariance < 40 ? '平稳' : rhythmVariance < 60 ? '起伏' : rhythmVariance < 80 ? '跌宕' : '剧烈'
  const rhythmColor = rhythmVariance < 20 ? '#34d399' : rhythmVariance < 40 ? '#84cc16' : rhythmVariance < 60 ? '#fbbf24' : rhythmVariance < 80 ? '#fb923c' : '#ef4444'

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5 overflow-hidden">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
          <span>🎼</span>
          情绪节奏预览
          <span className="text-sm text-film-gold font-normal">
            总时长: {formatTime(totalDuration)}
          </span>
        </h3>
        <div className="flex items-center gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md border border-white/10">
            <span className="text-gray-400">📈 峰值</span>
            <span className="text-red-400 font-semibold">#{peakIndex + 1} {peakIntensity}%</span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md border border-white/10">
            <span className="text-gray-400">📉 谷值</span>
            <span className="text-blue-400 font-semibold">#{valleyIndex + 1} {valleyIntensity}%</span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-md border border-white/10">
            <span className="text-gray-400">🎭 节奏</span>
            <span className="font-semibold" style={{ color: rhythmColor }}>{rhythmLabel}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full" style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)' }} />
            <span className="text-gray-400">情绪曲线</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[600px]"
          style={{ height: height }}
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#ef4444" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
            {points.map((_, i) => (
              <radialGradient key={`glow-${i}`} id={`glow-${i}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
              </radialGradient>
            ))}
          </defs>

          {[0, 25, 50, 75, 100].map((val) => {
            const y = padding.top + innerHeight - (val / 100) * innerHeight
            return (
              <g key={val}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke={val === 50 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)'}
                  strokeDasharray="4 4"
                />
                <text
                  x={padding.left - 10}
                  y={y + 4}
                  fill="rgba(255,255,255,0.3)"
                  fontSize="10"
                  textAnchor="end"
                >
                  {val}%
                </text>
              </g>
            )
          })}

          {timeTicks.map((tick) => {
            const xRatio = totalDuration === 0 ? 0 : tick.time / totalDuration
            const x = padding.left + xRatio * innerWidth
            return (
              <g key={tick.time}>
                <line
                  x1={x}
                  y1={padding.top}
                  x2={x}
                  y2={padding.top + innerHeight}
                  stroke={tick.major ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)'}
                />
                {tick.major && (
                  <text
                    x={x}
                    y={padding.top + innerHeight + 12}
                    fill="rgba(255,255,255,0.3)"
                    fontSize="9"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    {formatTime(tick.time)}
                  </text>
                )}
              </g>
            )
          })}

          {points.map((p) => {
            const emotion = EMOTIONS.find(e => e.type === p.shot.emotion)
            const isActive = activeShotId === p.shot.id
            const isHovered = hoveredIndex === p.index
            return (
              <g key={`bar-${p.shot.id}`}>
                <rect
                  x={p.startX}
                  y={padding.top + innerHeight + 20}
                  width={p.barWidth}
                  height={12}
                  rx={2}
                  fill={emotion?.color ?? '#fbbf24'}
                  fillOpacity={isActive ? 0.85 : isHovered ? 0.7 : 0.4}
                  stroke={isActive ? '#fff' : emotion?.color ?? '#fbbf24'}
                  strokeOpacity={isActive ? 1 : 0.3}
                  strokeWidth={isActive ? 1.5 : 0.5}
                  style={{ cursor: onShotClick ? 'pointer' : 'default', transition: 'all 0.15s ease' }}
                  onMouseEnter={() => setHoveredIndex(p.index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => onShotClick?.(p.shot.id)}
                />
                {p.barWidth > 30 && (
                  <text
                    x={p.x}
                    y={padding.top + innerHeight + 29}
                    fill="rgba(0,0,0,0.9)"
                    fontSize="8"
                    fontWeight="700"
                    textAnchor="middle"
                    style={{ pointerEvents: 'none' }}
                  >
                    {p.shot.duration}s
                  </text>
                )}
              </g>
            )
          })}

          {areaPath && (
            <path
              d={areaPath}
              fill="url(#areaGradient)"
            />
          )}

          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="url(#lineGradient)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((p) => {
            const emotion = EMOTIONS.find(e => e.type === p.shot.emotion)
            const isHovered = hoveredIndex === p.index
            const isActive = activeShotId === p.shot.id
            const isPeak = p.index === peakIndex
            const isValley = p.index === valleyIndex
            return (
              <g
                key={p.shot.id}
                style={{ cursor: onShotClick ? 'pointer' : 'default' }}
                onMouseEnter={() => setHoveredIndex(p.index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onShotClick?.(p.shot.id)}
              >
                {(isHovered || isActive) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="18"
                    fill={`url(#glow-${p.index})`}
                  />
                )}

                {isPeak && !isHovered && !isActive && (
                  <text
                    x={p.x}
                    y={p.y - 14}
                    fill="#ef4444"
                    fontSize="10"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    ↑高峰
                  </text>
                )}
                {isValley && !isHovered && !isActive && (
                  <text
                    x={p.x}
                    y={p.y + 22}
                    fill="#60a5fa"
                    fontSize="10"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    ↓低谷
                  </text>
                )}

                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered || isActive ? 9 : isPeak || isValley ? 7.5 : 5.5}
                  fill={emotion?.color ?? '#fbbf24'}
                  stroke={isPeak ? '#ef4444' : isValley ? '#60a5fa' : 'white'}
                  strokeWidth={isHovered || isActive ? 3 : isPeak || isValley ? 2.5 : 1.5}
                  style={{ transition: 'r 0.15s ease' }}
                />

                <text
                  x={p.x}
                  y={padding.top + innerHeight - 2}
                  fill={isActive ? '#fbbf24' : 'rgba(255,255,255,0.45)'}
                  fontSize="9"
                  textAnchor="middle"
                  fontWeight={isActive ? 700 : 400}
                  style={{ pointerEvents: 'none' }}
                >
                  #{p.index + 1}
                </text>

                {(isHovered || isActive) && (
                  <>
                    <rect
                      x={Math.max(padding.left, Math.min(width - padding.right - 190, p.x - 95))}
                      y={Math.max(padding.top, p.y - 70)}
                      width="190"
                      height="60"
                      rx="8"
                      fill="rgba(15, 23, 42, 0.97)"
                      stroke={emotion?.color ?? '#fbbf24'}
                      strokeWidth="1"
                    />
                    <text
                      x={p.x}
                      y={Math.max(padding.top + 16, p.y - 50)}
                      fill="white"
                      fontSize="11"
                      fontWeight="700"
                      textAnchor="middle"
                    >
                      镜头 {p.index + 1} · {p.shot.emotionLabel}
                    </text>
                    <text
                      x={p.x}
                      y={Math.max(padding.top + 32, p.y - 34)}
                      fill={emotion?.color ?? '#fbbf24'}
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      强度 {p.shot.emotionIntensity}% · 时长 {p.shot.duration}s
                    </text>
                    <text
                      x={p.x}
                      y={Math.max(padding.top + 46, p.y - 20)}
                      fill="rgba(255,255,255,0.5)"
                      fontSize="9"
                      textAnchor="middle"
                    >
                      {formatTime(p.startTime)} → {formatTime(p.endTime)}
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5 flex-wrap gap-3">
        <div className="flex flex-wrap gap-1.5">
          {shots.map((s, i) => {
            const emotion = EMOTIONS.find(e => e.type === s.emotion)
            const isPeak = i === peakIndex
            const isValley = i === valleyIndex
            return (
              <div
                key={s.id}
                className={`h-6 px-1.5 rounded-md cursor-pointer transition-all border flex items-center justify-center text-[9px] font-bold ${activeShotId === s.id ? 'scale-125 border-white shadow-lg z-10' : isPeak || isValley ? 'border-white/60' : 'border-white/20 hover:scale-110'}`}
                style={{
                  backgroundColor: `${emotion?.color}70`,
                  minWidth: `${Math.max(24, s.duration * 2.5)}px`,
                }}
                title={`#${i + 1} ${s.emotionLabel} (${s.emotionIntensity}%) · ${s.duration}s${isPeak ? ' [高峰]' : ''}${isValley ? ' [低谷]' : ''}`}
                onClick={() => onShotClick?.(s.id)}
              >
                {i + 1}
                {isPeak && <span className="ml-0.5 text-[8px]">▲</span>}
                {isValley && <span className="ml-0.5 text-[8px]">▼</span>}
              </div>
            )
          })}
        </div>
        <div className="flex items-center gap-4 text-xs flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-gray-400">平均强度</span>
            <span className="text-film-gold font-semibold text-sm">{avgIntensity}%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">节奏起伏</span>
            <div className="w-16 h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${rhythmVariance}%`, backgroundColor: rhythmColor }}
              />
            </div>
            <span className="font-semibold" style={{ color: rhythmColor }}>{rhythmVariance}%</span>
          </div>
        </div>
      </div>
    </div>
  )
}
