import { useMemo, useState } from 'react'
import type { Shot, ActorStateSystemState, RelationshipType } from '@/types'
import {
  getRelationshipLabel,
  getRelationshipColor,
} from '@/services/characterState'

interface CharacterRelationshipGraphProps {
  shots: Shot[]
  actorState: ActorStateSystemState
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

interface GraphNode {
  id: string
  name: string
  color: string
  x: number
  y: number
  appearances: number
}

interface GraphEdge {
  from: string
  to: string
  type: RelationshipType
  intensity: number
  interactions: number
}

const RELATIONSHIP_TYPE_COLORS: Record<RelationshipType, string> = {
  ally: '#10b981',
  rival: '#f97316',
  lover: '#ec4899',
  family: '#6366f1',
  mentor: '#8b5cf6',
  stranger: '#6b7280',
  enemy: '#ef4444',
}

export function CharacterRelationshipGraph({
  shots,
  actorState,
  activeShotId,
  onActiveShotChange: _onActiveShotChange,
}: CharacterRelationshipGraphProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [selectedRelType, setSelectedRelType] = useState<RelationshipType | 'all'>('all')

  const { nodes, edges } = useMemo(() => {
    if (actorState.characters.length === 0) return { nodes: [], edges: [] }

    const centerX = 350
    const centerY = 220
    const radius = Math.min(160, 40 + actorState.characters.length * 25)
    const charNodes: GraphNode[] = actorState.characters.map((char, i) => {
      const angle = (2 * Math.PI * i) / actorState.characters.length - Math.PI / 2
      const appearances = shots.filter((s) => s.content.includes(char.name)).length
      return {
        id: char.id,
        name: char.name,
        color: char.color,
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
        appearances,
      }
    })

    const charEdges: GraphEdge[] = actorState.relationships
      .filter((rel) => selectedRelType === 'all' || rel.type === selectedRelType)
      .map((rel) => ({
        from: rel.characterA,
        to: rel.characterB,
        type: rel.type,
        intensity: rel.intensity,
        interactions: rel.interactions,
      }))

    return { nodes: charNodes, edges: charEdges }
  }, [actorState.characters, actorState.relationships, shots, selectedRelType])

  const activeRelationships = useMemo(() => {
    if (!activeShotId) return new Set<string>()
    const relIds = new Set<string>()
    for (const rel of actorState.relationships) {
      if (rel.lastInteractionShotId === activeShotId) {
        relIds.add([rel.characterA, rel.characterB].sort().join('_'))
      }
    }
    return relIds
  }, [actorState.relationships, activeShotId])

  const svgWidth = 700
  const svgHeight = 440

  const allRelTypes: RelationshipType[] = ['ally', 'rival', 'lover', 'family', 'mentor', 'enemy']

  const relatedChars = useMemo(() => {
    if (!hoveredNodeId) return new Set<string>()
    const related = new Set<string>()
    related.add(hoveredNodeId)
    for (const edge of edges) {
      if (edge.from === hoveredNodeId) related.add(edge.to)
      if (edge.to === hoveredNodeId) related.add(edge.from)
    }
    return related
  }, [hoveredNodeId, edges])

  const relTypeCounts = useMemo(() => {
    const counts: Partial<Record<RelationshipType, number>> = {}
    for (const rel of actorState.relationships) {
      counts[rel.type] = (counts[rel.type] ?? 0) + 1
    }
    return counts
  }, [actorState.relationships])

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 border-b border-white/5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
            <span>🕸️</span>
            角色关系图
            <span className="text-xs text-film-gold font-normal">
              {actorState.relationships.length} 条关系
            </span>
          </h3>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setSelectedRelType('all')}
              className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-all ${
                selectedRelType === 'all'
                  ? 'bg-white/10 text-white border-white/20'
                  : 'bg-white/5 text-gray-400 border-white/5 hover:text-white'
              }`}
            >
              全部
            </button>
            {allRelTypes.map((type) => (
              <button
                key={type}
                onClick={() => setSelectedRelType(type)}
                className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-all flex items-center gap-1 ${
                  selectedRelType === type
                    ? 'border-white/20'
                    : 'bg-white/5 border-white/5 hover:text-white'
                }`}
                style={{
                  backgroundColor: selectedRelType === type ? `${RELATIONSHIP_TYPE_COLORS[type]}30` : undefined,
                  color: selectedRelType === type ? RELATIONSHIP_TYPE_COLORS[type] : undefined,
                  borderColor: selectedRelType === type ? `${RELATIONSHIP_TYPE_COLORS[type]}50` : undefined,
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: RELATIONSHIP_TYPE_COLORS[type] }} />
                {getRelationshipLabel(type)}
                {relTypeCounts[type] && (
                  <span className="opacity-60">({relTypeCounts[type]})</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-5">
        {nodes.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-sm">暂无角色关系数据</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full min-w-[500px]"
                style={{ height: svgHeight }}
              >
                <defs>
                  {nodes.map((node) => (
                    <radialGradient key={`glow-${node.id}`} id={`node-glow-${node.id}`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={node.color} stopOpacity="0.4" />
                      <stop offset="100%" stopColor={node.color} stopOpacity="0" />
                    </radialGradient>
                  ))}
                </defs>

                {edges.map((edge, i) => {
                  const fromNode = nodes.find((n) => n.id === edge.from)
                  const toNode = nodes.find((n) => n.id === edge.to)
                  if (!fromNode || !toNode) return null

                  const edgeKey = [edge.from, edge.to].sort().join('_')
                  const isActive = activeRelationships.has(edgeKey)
                  const isHighlighted = hoveredNodeId === null || relatedChars.has(edge.from) || relatedChars.has(edge.to)
                  const relColor = getRelationshipColor(edge.type)

                  const midX = (fromNode.x + toNode.x) / 2
                  const midY = (fromNode.y + toNode.y) / 2

                  const dx = toNode.x - fromNode.x
                  const dy = toNode.y - fromNode.y
                  const perpX = -dy * 0.15
                  const perpY = dx * 0.15
                  const curveX = midX + perpX
                  const curveY = midY + perpY

                  return (
                    <g key={`edge-${i}`}>
                      <path
                        d={`M ${fromNode.x} ${fromNode.y} Q ${curveX} ${curveY} ${toNode.x} ${toNode.y}`}
                        fill="none"
                        stroke={relColor}
                        strokeWidth={isActive ? 3 : Math.max(1, edge.intensity / 30)}
                        strokeDasharray={edge.type === 'enemy' ? '6 3' : edge.type === 'stranger' ? '2 4' : 'none'}
                        opacity={isHighlighted ? (isActive ? 1 : 0.6) : 0.1}
                        style={{ transition: 'opacity 0.2s ease' }}
                      />

                      {(isHighlighted || isActive) && (
                        <>
                          <circle
                            cx={curveX}
                            cy={curveY}
                            r="10"
                            fill={`${relColor}20`}
                            stroke={relColor}
                            strokeWidth="1"
                          />
                          <text
                            x={curveX}
                            y={curveY + 1}
                            fill={relColor}
                            fontSize="7"
                            fontWeight="600"
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {edge.interactions}
                          </text>
                        </>
                      )}
                    </g>
                  )
                })}

                {nodes.map((node) => {
                  const isHovered = hoveredNodeId === node.id
                  const isRelated = hoveredNodeId === null || relatedChars.has(node.id)
                  const nodeRadius = 22 + Math.min(node.appearances * 2, 10)

                  return (
                    <g
                      key={node.id}
                      style={{ cursor: 'pointer', transition: 'opacity 0.2s ease' }}
                      opacity={isRelated ? 1 : 0.2}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                    >
                      {isHovered && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={nodeRadius + 15}
                          fill={`url(#node-glow-${node.id})`}
                        />
                      )}

                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={nodeRadius}
                        fill={`${node.color}25`}
                        stroke={node.color}
                        strokeWidth="2"
                      />

                      <text
                        x={node.x}
                        y={node.y + 1}
                        fill="white"
                        fontSize="12"
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {node.name}
                      </text>

                      <text
                        x={node.x}
                        y={node.y + nodeRadius + 14}
                        fill="rgba(255,255,255,0.4)"
                        fontSize="9"
                        textAnchor="middle"
                      >
                        {node.appearances}次出场
                      </text>

                      {isHovered && (
                        <>
                          <rect
                            x={node.x - 70}
                            y={node.y - nodeRadius - 45}
                            width="140"
                            height="32"
                            rx="6"
                            fill="rgba(15, 23, 42, 0.95)"
                            stroke={node.color}
                            strokeWidth="1"
                          />
                          <text
                            x={node.x}
                            y={node.y - nodeRadius - 28}
                            fill="white"
                            fontSize="10"
                            fontWeight="600"
                            textAnchor="middle"
                          >
                            {node.name}
                          </text>
                          <text
                            x={node.x}
                            y={node.y - nodeRadius - 18}
                            fill={node.color}
                            fontSize="8"
                            textAnchor="middle"
                          >
                            出场 {node.appearances} 次 · {edges.filter((e) => e.from === node.id || e.to === node.id).length} 条关系
                          </text>
                        </>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>

            <div className="mt-3 pt-3 border-t border-white/5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  {allRelTypes.map((type) => (
                    <div key={type} className="flex items-center gap-1.5">
                      <span
                        className="w-6 h-0.5"
                        style={{
                          backgroundColor: getRelationshipColor(type),
                          borderStyle: type === 'enemy' ? 'dashed' : 'solid',
                        }}
                      />
                      <span className="text-[10px] text-gray-400">{getRelationshipLabel(type)}</span>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] text-gray-500">
                  悬停角色查看关联 · 线条粗细表示互动强度
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
