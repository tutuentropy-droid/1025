import { useMemo, useState } from 'react'
import type { Shot, NonlinearNarrativeState, AudiencePathNode } from '@/types'
import { generateAudiencePath } from '@/services/nonlinearNarrative'

interface AudiencePathChartProps {
  shots: Shot[]
  narrativeState: NonlinearNarrativeState
  activeShotId: string | null
  onShotClick?: (shotId: string) => void
}

const NODE_COLORS: Record<AudiencePathNode['type'], string> = {
  'mystery': '#6366f1',
  'reveal': '#fbbf24',
  'turning point': '#f97316',
  'climax': '#ef4444',
  'resolution': '#34d399',
  'normal': '#94a3b8',
}

const NODE_LABELS: Record<AudiencePathNode['type'], string> = {
  'mystery': '悬念',
  'reveal': '揭示',
  'turning point': '转折',
  'climax': '高潮',
  'resolution': '结局',
  'normal': '叙事',
}

export function AudiencePathChart({
  shots,
  narrativeState,
  activeShotId,
  onShotClick,
}: AudiencePathChartProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)

  const audiencePath = useMemo(
    () => generateAudiencePath(shots, narrativeState),
    [shots, narrativeState],
  )

  const chartData = useMemo(() => {
    const width = 900
    const height = 280
    const padding = { top: 40, right: 30, bottom: 50, left: 60 }
    const innerWidth = width - padding.left - padding.right
    const innerHeight = height - padding.top - padding.bottom
    const nodeCount = audiencePath.nodes.length

    const positionedNodes = audiencePath.nodes.map((node, i) => {
      const xRatio = nodeCount <= 1 ? 0.5 : i / (nodeCount - 1)
      const yRatio = node.y / 100
      return {
        ...node,
        x: padding.left + xRatio * innerWidth,
        y: padding.top + yRatio * innerHeight,
        realX: xRatio,
      }
    })

    const areaPath =
      positionedNodes.length >= 2
        ? `M ${positionedNodes[0].x} ${padding.top + innerHeight} L ${positionedNodes
            .map((n) => `${n.x} ${n.y}`)
            .join(' L ')} L ${positionedNodes[positionedNodes.length - 1].x} ${
            padding.top + innerHeight
          } Z`
        : ''

    const linePath =
      positionedNodes.length >= 2
        ? `M ${positionedNodes.map((n) => `${n.x} ${n.y}`).join(' L ')}`
        : ''

    return {
      width,
      height,
      padding,
      innerWidth,
      innerHeight,
      nodes: positionedNodes,
      areaPath,
      linePath,
    }
  }, [audiencePath])

  const { overallComplexity, mysteryScore, satisfactionScore } = audiencePath

  const getComplexityLabel = (score: number) => {
    if (score < 30) return { label: '简单', color: '#34d399' }
    if (score < 50) return { label: '适中', color: '#fbbf24' }
    if (score < 70) return { label: '复杂', color: '#f97316' }
    return { label: '烧脑', color: '#ef4444' }
  }

  const complexityInfo = getComplexityLabel(overallComplexity)

  return (
    <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden">
      <div className="px-4 pt-4 pb-2 flex items-center justify-between flex-wrap gap-3">
        <h4 className="text-sm font-medium text-white flex items-center gap-2">
          <span>🧭</span>
          观众理解路径图
          <span className="text-xs text-gray-400 font-normal">
            Audience Understanding Path
          </span>
        </h4>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-md border border-white/10">
            <span className="text-[10px] text-gray-400">🧠 复杂度</span>
            <span className="text-xs font-semibold" style={{ color: complexityInfo.color }}>
              {complexityInfo.label} {overallComplexity}%
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-md border border-white/10">
            <span className="text-[10px] text-gray-400">❓ 悬念度</span>
            <span className="text-xs font-semibold text-indigo-400">
              {mysteryScore}%
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-md border border-white/10">
            <span className="text-[10px] text-gray-400">✨ 满足感</span>
            <span className="text-xs font-semibold text-emerald-400">
              {satisfactionScore}%
            </span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartData.width} ${chartData.height}`}
          className="w-full min-w-[600px]"
          style={{ height: chartData.height }}
        >
          <defs>
            <linearGradient id="audienceAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="audienceLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="50%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            {chartData.nodes.map((n) => (
              <radialGradient key={`glow-${n.id}`} id={`audience-glow-${n.id}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={NODE_COLORS[n.type]} stopOpacity="0.5" />
                <stop offset="100%" stopColor={NODE_COLORS[n.type]} stopOpacity="0" />
              </radialGradient>
            ))}
          </defs>

          {[0, 25, 50, 75, 100].map((val) => {
            const y = chartData.padding.top + chartData.innerHeight - (val / 100) * chartData.innerHeight
            return (
              <g key={val}>
                <line
                  x1={chartData.padding.left}
                  y1={y}
                  x2={chartData.width - chartData.padding.right}
                  y2={y}
                  stroke={val === 50 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)'}
                  strokeDasharray="4 4"
                />
                <text
                  x={chartData.padding.left - 8}
                  y={y + 4}
                  fill="rgba(255,255,255,0.25)"
                  fontSize="9"
                  textAnchor="end"
                >
                  {val}%
                </text>
              </g>
            )
          })}

          <text
            x={10}
            y={chartData.padding.top + chartData.innerHeight / 2}
            fill="rgba(255,255,255,0.3)"
            fontSize="9"
            textAnchor="middle"
            transform={`rotate(-90, 10, ${chartData.padding.top + chartData.innerHeight / 2})`}
          >
            理解程度
          </text>

          {chartData.areaPath && (
            <path d={chartData.areaPath} fill="url(#audienceAreaGrad)" />
          )}

          {chartData.linePath && (
            <path
              d={chartData.linePath}
              fill="none"
              stroke="url(#audienceLineGrad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {chartData.nodes.map((node) => {
            const isActive = activeShotId === node.shotId
            const isHovered = hoveredNodeId === node.id
            const shot = shots.find((s) => s.id === node.shotId)

            return (
              <g
                key={node.id}
                style={{ cursor: onShotClick ? 'pointer' : 'default' }}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onClick={() => onShotClick?.(node.shotId)}
              >
                {(isHovered || isActive) && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="22"
                    fill={`url(#audience-glow-${node.id})`}
                  />
                )}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isHovered || isActive ? 10 : node.type !== 'normal' ? 8 : 6}
                  fill={NODE_COLORS[node.type]}
                  stroke={isActive ? '#fff' : 'rgba(255,255,255,0.7)'}
                  strokeWidth={isActive ? 2.5 : 1.5}
                  style={{ transition: 'r 0.15s ease' }}
                />

                {node.type !== 'normal' && (
                  <text
                    x={node.x}
                    y={node.y - 14}
                    fill={NODE_COLORS[node.type]}
                    fontSize="9"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {NODE_LABELS[node.type]}
                  </text>
                )}

                <text
                  x={node.x}
                  y={chartData.padding.top + chartData.innerHeight + 16}
                  fill={isActive ? '#fbbf24' : 'rgba(255,255,255,0.35)'}
                  fontSize="9"
                  textAnchor="middle"
                  fontWeight={isActive ? 600 : 400}
                >
                  #{node.x + 1}
                </text>

                {(isHovered || isActive) && shot && (
                  <>
                    <rect
                      x={Math.max(
                        chartData.padding.left,
                        Math.min(
                          chartData.width - chartData.padding.right - 180,
                          node.x - 90,
                        ),
                      )}
                      y={Math.max(chartData.padding.top, node.y - 60)}
                      width="180"
                      height="52"
                      rx="8"
                      fill="rgba(15, 23, 42, 0.95)"
                      stroke={NODE_COLORS[node.type]}
                      strokeWidth="1"
                    />
                    <text
                      x={node.x}
                      y={Math.max(chartData.padding.top + 16, node.y - 44)}
                      fill="white"
                      fontSize="10"
                      fontWeight="700"
                      textAnchor="middle"
                    >
                      {node.label} · {NODE_LABELS[node.type]}
                    </text>
                    <text
                      x={node.x}
                      y={Math.max(chartData.padding.top + 30, node.y - 30)}
                      fill={NODE_COLORS[node.type]}
                      fontSize="9"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      理解度 {node.understandingLevel}% · 情绪 {node.emotionalIntensity}%
                    </text>
                    <text
                      x={node.x}
                      y={Math.max(chartData.padding.top + 44, node.y - 16)}
                      fill="rgba(255,255,255,0.5)"
                      fontSize="8"
                      textAnchor="middle"
                    >
                      {shot.content.slice(0, 25)}
                    </text>
                  </>
                )}
              </g>
            )
          })}

          <text
            x={chartData.width / 2}
            y={chartData.height - 10}
            fill="rgba(255,255,255,0.25)"
            fontSize="9"
            textAnchor="middle"
          >
            观影进度 →
          </text>
        </svg>
      </div>

      <div className="px-4 pb-4 pt-2 border-t border-white/5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            {(['mystery', 'turning point', 'climax', 'resolution', 'normal'] as const).map(
              (type) => (
                <div key={type} className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: NODE_COLORS[type] }}
                  />
                  <span className="text-[10px] text-gray-400">{NODE_LABELS[type]}</span>
                </div>
              ),
            )}
          </div>

          <div className="text-[10px] text-gray-500">
            共 {audiencePath.nodes.length} 个叙事节点 · {audiencePath.connections.filter((c) => c.type !== 'chronological').length} 次时间跳跃
          </div>
        </div>
      </div>
    </div>
  )
}
