import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import type { Shot, NonlinearNarrativeState, NarrativeModeType } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import {
  NARRATIVE_MODES,
  applyNarrativeMode,
  reorderViewingOrder,
  toggleActCollapse,
  getActForShot,
  moveShotToAct,
} from '@/services/nonlinearNarrative'
import { AudiencePathChart } from './AudiencePathChart'

interface NonlinearNarrativeEditorProps {
  shots: Shot[]
  narrativeState: NonlinearNarrativeState
  onChange: (state: NonlinearNarrativeState) => void
  onChangeCommit?: (state: NonlinearNarrativeState) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

const PIXELS_PER_SHOT = 120
const SHOT_HEIGHT = 64
const TRACK_PADDING = 20

type DragState = {
  isDragging: boolean
  shotId: string | null
  startX: number
  startY: number
  fromIndex: number
  overIndex: number
  source: 'viewing' | 'real'
}

export function NonlinearNarrativeEditor({
  shots,
  narrativeState,
  onChange,
  onChangeCommit,
  activeShotId,
  onActiveShotChange,
}: NonlinearNarrativeEditorProps) {
  const [drag, setDrag] = useState<DragState>({
    isDragging: false,
    shotId: null,
    startX: 0,
    startY: 0,
    fromIndex: 0,
    overIndex: 0,
    source: 'viewing',
  })
  const [showActPanel, setShowActPanel] = useState(true)
  const [draggedShotId, setDraggedShotId] = useState<string | null>(null)

  const viewingTrackRef = useRef<HTMLDivElement>(null)
  const realTrackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState>(drag)
  dragRef.current = drag

  const viewingOrder = useMemo(
    () => [...narrativeState.timelineShots].sort((a, b) => a.viewingOrderIndex - b.viewingOrderIndex),
    [narrativeState.timelineShots],
  )

  const realOrder = useMemo(
    () => [...narrativeState.timelineShots].sort((a, b) => a.realTimeIndex - b.realTimeIndex),
    [narrativeState.timelineShots],
  )

  const totalWidth = useMemo(
    () => TRACK_PADDING * 2 + shots.length * PIXELS_PER_SHOT + 40,
    [shots.length],
  )

  const handleModeChange = useCallback(
    (mode: NarrativeModeType) => {
      const newState = applyNarrativeMode(narrativeState, mode, shots)
      onChange(newState)
      onChangeCommit?.(newState)
    },
    [narrativeState, shots, onChange, onChangeCommit],
  )

  const handleActToggle = useCallback(
    (actId: string) => {
      onChange(toggleActCollapse(narrativeState, actId))
    },
    [narrativeState, onChange],
  )

  const handleShotDragStart = (
    e: React.MouseEvent,
    shotId: string,
    index: number,
    source: 'viewing' | 'real',
  ) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    setDrag({
      isDragging: true,
      shotId,
      startX: e.clientX,
      startY: e.clientY,
      fromIndex: index,
      overIndex: index,
      source,
    })
    onActiveShotChange(shotId)
  }

  const getIndexFromX = useCallback(
    (clientX: number, ref: React.RefObject<HTMLDivElement>): number => {
      if (!ref.current) return 0
      const rect = ref.current.getBoundingClientRect()
      const relX = clientX - rect.left - TRACK_PADDING + ref.current.scrollLeft
      const idx = Math.floor(relX / PIXELS_PER_SHOT)
      return Math.max(0, Math.min(shots.length - 1, idx))
    },
    [shots.length],
  )

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const d = dragRef.current
      if (!d.isDragging || !d.shotId) return

      if (d.source === 'viewing') {
        const overIdx = getIndexFromX(e.clientX, viewingTrackRef)
        if (overIdx !== d.overIndex) {
          setDrag((prev) => ({ ...prev, overIndex: overIdx }))
        }
      }
    },
    [getIndexFromX],
  )

  const handleMouseUp = useCallback(() => {
    const d = dragRef.current
    if (d.isDragging && d.shotId && d.source === 'viewing' && d.overIndex !== d.fromIndex) {
      const newState = reorderViewingOrder(narrativeState, d.fromIndex, d.overIndex)
      onChange(newState)
      onChangeCommit?.(newState)
    }

    setDrag({
      isDragging: false,
      shotId: null,
      startX: 0,
      startY: 0,
      fromIndex: 0,
      overIndex: 0,
      source: 'viewing',
    })
  }, [narrativeState, onChange, onChangeCommit])

  useEffect(() => {
    if (drag.isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      document.body.style.userSelect = 'none'
      document.body.style.cursor = 'grabbing'
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
        document.body.style.userSelect = ''
        document.body.style.cursor = ''
      }
    }
  }, [drag.isDragging, handleMouseMove, handleMouseUp])

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDropOnAct = (e: React.DragEvent, actId: string) => {
    e.preventDefault()
    if (draggedShotId) {
      onChange(moveShotToAct(narrativeState, draggedShotId, actId))
      setDraggedShotId(null)
    }
  }

  const handleShotDragStartHTML5 = (e: React.DragEvent, shotId: string) => {
    setDraggedShotId(shotId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const renderShotCard = (
    shot: Shot,
    index: number,
    isActive: boolean,
    isDragging: boolean,
    isOver: boolean,
    showRealIndex: boolean,
    realIndex: number,
  ) => {
    const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
    const act = getActForShot(narrativeState, shot.id)

    return (
      <div
        key={shot.id}
        className={`absolute top-0 rounded-lg overflow-hidden transition-all duration-150 ${
          isDragging ? 'opacity-40 scale-95' : ''
        } ${isActive ? 'ring-2 ring-film-gold z-10' : 'hover:shadow-lg hover:shadow-white/10'} ${
          isOver ? 'ring-2 ring-dashed ring-film-gold/50' : ''
        }`}
        style={{
          left: index * PIXELS_PER_SHOT + TRACK_PADDING,
          width: PIXELS_PER_SHOT - 8,
          height: SHOT_HEIGHT,
          background: `linear-gradient(135deg, ${emotion?.color}30 0%, ${emotion?.color}10 100%)`,
          borderLeft: `3px solid ${emotion?.color}`,
          cursor: 'grab',
        }}
        draggable
        onDragStart={(e) => handleShotDragStartHTML5(e, shot.id)}
        onMouseDown={(e) =>
          handleShotDragStart(e, shot.id, index, showRealIndex ? 'real' : 'viewing')
        }
        onClick={(e) => {
          e.stopPropagation()
          onActiveShotChange(isActive ? null : shot.id)
        }}
      >
        <div className="h-full flex flex-col justify-center px-2.5 gap-1">
          <div className="flex items-center justify-between">
            <span
              className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-black"
              style={{ backgroundColor: emotion?.color }}
            >
              {showRealIndex ? index + 1 : realIndex + 1}
            </span>
            {act && (
              <span
                className="text-[9px] px-1.5 py-0.5 rounded font-medium"
                style={{ backgroundColor: act.color + '40', color: act.color }}
              >
                {act.label.split(' · ')[0]}
              </span>
            )}
          </div>
          <div className="text-[11px] font-semibold text-white truncate">
            {shot.emotionLabel}
          </div>
          <div className="text-[9px] text-white/50 truncate">
            {shot.content.slice(0, 18)}
          </div>
        </div>

        {showRealIndex && (
          <div className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-film-indigo border border-white/20 flex items-center justify-center text-[9px] font-bold text-film-gold">
            {realIndex + 1}
          </div>
        )}
      </div>
    )
  }

  const renderConnectionLines = () => {
    const lines: JSX.Element[] = []

    viewingOrder.forEach((ts, viewingIdx) => {
      const realIdx = ts.realTimeIndex
      const shot = shots.find((s) => s.id === ts.shotId)
      if (!shot) return

      const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
      const isFlashback = realIdx > viewingIdx + 1 || realIdx < viewingIdx - 1

      lines.push(
        <line
          key={`conn-${ts.shotId}`}
          x1={viewingIdx * PIXELS_PER_SHOT + PIXELS_PER_SHOT / 2 + TRACK_PADDING}
          y1={0}
          x2={realIdx * PIXELS_PER_SHOT + PIXELS_PER_SHOT / 2 + TRACK_PADDING}
          y2={1}
          stroke={emotion?.color ?? '#fff'}
          strokeWidth={isFlashback ? 2 : 1}
          strokeDasharray={isFlashback ? '6 4' : 'none'}
          opacity={isFlashback ? 0.6 : 0.3}
        />,
      )
    })

    return lines
  }

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 border-b border-white/5">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
            <span>🔄</span>
            非线性叙事编辑器
            <span className="text-sm text-film-gold font-normal">
              {NARRATIVE_MODES.find((m) => m.type === narrativeState.mode)?.label}
            </span>
          </h3>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowActPanel(!showActPanel)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                showActPanel
                  ? 'bg-film-gold/20 text-film-gold border-film-gold/30'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:bg-white/10'
              }`}
            >
              📑 章节分组
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {NARRATIVE_MODES.map((mode) => (
            <button
              key={mode.type}
              onClick={() => handleModeChange(mode.type)}
              className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all flex flex-col items-start gap-0.5 ${
                narrativeState.mode === mode.type
                  ? 'bg-film-gold/20 text-film-gold border-film-gold/30'
                  : 'bg-white/5 text-gray-300 border-white/10 hover:text-white hover:bg-white/10'
              }`}
              title={mode.description}
            >
              <span className="flex items-center gap-1.5">
                <span>{mode.icon}</span>
                <span>{mode.label}</span>
              </span>
              <span className="text-[10px] opacity-60 font-normal">{mode.example}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex">
        {showActPanel && (
          <div className="w-56 border-r border-white/5 p-4 flex-shrink-0">
            <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
              📑 章节分组
            </h4>
            <div className="space-y-2">
              {narrativeState.acts.map((act) => (
                <div
                  key={act.id}
                  className="rounded-lg border border-white/10 overflow-hidden bg-white/5"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropOnAct(e, act.id)}
                >
                  <div
                    className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-white/5 transition-colors"
                    onClick={() => handleActToggle(act.id)}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: act.color }}
                      />
                      <span className="text-xs font-medium text-white truncate max-w-[120px]">
                        {act.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-gray-400">
                        {act.shotIds.length}镜
                      </span>
                      <span className="text-gray-500 text-xs">
                        {act.collapsed ? '▼' : '▲'}
                      </span>
                    </div>
                  </div>

                  {!act.collapsed && (
                    <div className="px-3 pb-2">
                      <p className="text-[10px] text-gray-500 mb-2">{act.description}</p>
                      <div className="flex flex-wrap gap-1">
                        {act.shotIds.slice(0, 6).map((sid) => {
                          const shot = shots.find((s) => s.id === sid)
                          const ts = narrativeState.timelineShots.find(
                            (t) => t.shotId === sid,
                          )
                          if (!shot) return null
                          return (
                            <div
                              key={sid}
                              className="w-6 h-6 rounded flex items-center justify-center text-[9px] font-bold text-black cursor-default"
                              style={{ backgroundColor: act.color + '80' }}
                              title={`镜头 ${(ts?.realTimeIndex ?? 0) + 1}: ${shot.emotionLabel}`}
                            >
                              {(ts?.realTimeIndex ?? 0) + 1}
                            </div>
                          )
                        })}
                        {act.shotIds.length > 6 && (
                          <div className="w-6 h-6 rounded flex items-center justify-center text-[9px] text-gray-400 bg-white/5">
                            +{act.shotIds.length - 6}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-white/5 border border-white/10">
              <p className="text-[10px] text-gray-400 leading-relaxed">
                💡 提示：将镜头拖拽到章节中可重新分组。点击章节标题可折叠/展开。
              </p>
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-300">🎬 观影顺序</span>
                <span className="text-[10px] text-gray-500">（拖拽可调整）</span>
              </div>
              <span className="text-[10px] text-gray-500 font-mono">
                共 {shots.length} 个镜头
              </span>
            </div>

            <div
              ref={viewingTrackRef}
              className="overflow-x-auto overflow-y-visible bg-white/5 rounded-xl border border-white/10 p-2"
              style={{ scrollbarWidth: 'thin' }}
            >
              <div
                className="relative select-none"
                style={{ width: totalWidth, height: SHOT_HEIGHT + 8 }}
              >
                {viewingOrder.map((ts, idx) => {
                  const shot = shots.find((s) => s.id === ts.shotId)
                  if (!shot) return null
                  const isActive = activeShotId === shot.id
                  const isDraggingThis = drag.isDragging && drag.shotId === shot.id
                  const isOver = drag.isDragging && drag.overIndex === idx && drag.source === 'viewing'

                  return renderShotCard(
                    shot,
                    idx,
                    isActive,
                    isDraggingThis,
                    isOver,
                    false,
                    ts.realTimeIndex,
                  )
                })}

                {drag.isDragging && drag.shotId && drag.source === 'viewing' && (
                  <div
                    className="absolute z-30 pointer-events-none opacity-90 rounded-lg shadow-2xl shadow-black/50 border-2 border-film-gold/60"
                    style={{
                      left: drag.overIndex * PIXELS_PER_SHOT + TRACK_PADDING,
                      top: 0,
                      width: PIXELS_PER_SHOT - 8,
                      height: SHOT_HEIGHT,
                      background: 'linear-gradient(135deg, #f59e0b50 0%, #6366f150 100%)',
                    }}
                  >
                    <div className="h-full flex items-center justify-center text-xs text-white font-semibold">
                      ⇄ 移动到 #{drag.overIndex + 1}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="relative h-16 my-2">
              <div className="absolute inset-x-0 top-0 bottom-0 overflow-hidden rounded-lg border border-dashed border-white/10">
                <svg
                  className="w-full h-full"
                  viewBox={`0 0 ${totalWidth} 100`}
                  preserveAspectRatio="none"
                >
                  {renderConnectionLines()}
                </svg>
              </div>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-film-indigo px-3 py-1 rounded-full border border-white/10">
                <span className="text-[10px] text-gray-400">时间映射 ↕</span>
              </div>
            </div>

            <div className="mb-2 flex items-center gap-2">
              <span className="text-xs font-medium text-gray-300">⏱️ 真实时间顺序</span>
              <span className="text-[10px] text-gray-500">（故事发生的先后顺序）</span>
            </div>

            <div
              ref={realTrackRef}
              className="overflow-x-auto overflow-y-visible bg-white/5 rounded-xl border border-white/10 p-2"
              style={{ scrollbarWidth: 'thin' }}
            >
              <div
                className="relative select-none"
                style={{ width: totalWidth, height: SHOT_HEIGHT + 8 }}
              >
                {realOrder.map((ts, idx) => {
                  const shot = shots.find((s) => s.id === ts.shotId)
                  if (!shot) return null
                  const isActive = activeShotId === shot.id

                  return (
                    <div
                      key={shot.id}
                      className={`absolute top-0 rounded-lg overflow-hidden transition-all duration-150 ${
                        isActive ? 'ring-2 ring-film-gold z-10' : 'hover:shadow-lg hover:shadow-white/10'
                      }`}
                      style={{
                        left: idx * PIXELS_PER_SHOT + TRACK_PADDING,
                        width: PIXELS_PER_SHOT - 8,
                        height: SHOT_HEIGHT,
                        background: `linear-gradient(135deg, ${EMOTIONS.find((e) => e.type === shot.emotion)?.color}20 0%, ${EMOTIONS.find((e) => e.type === shot.emotion)?.color}08 100%)`,
                        borderLeft: `3px solid ${EMOTIONS.find((e) => e.type === shot.emotion)?.color}80`,
                        opacity: 0.85,
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        onActiveShotChange(isActive ? null : shot.id)
                      }}
                    >
                      <div className="h-full flex flex-col justify-center px-2.5 gap-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-black"
                            style={{
                              backgroundColor: EMOTIONS.find((e) => e.type === shot.emotion)?.color + '80',
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-[10px] text-gray-400">观影 #{ts.viewingOrderIndex + 1}</span>
                        </div>
                        <div className="text-[10px] text-gray-300 truncate">
                          {shot.content.slice(0, 16)}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[10px] text-gray-500">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-px bg-white/30" />
                  <span>顺序跳转</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-px border-t border-dashed border-white/50" />
                  <span>时间跳跃</span>
                </div>
              </div>
              <span>💡 拖拽上方时间轴的镜头可调整观影顺序</span>
            </div>
          </div>

          <div className="px-4 pb-4">
            <AudiencePathChart
              shots={shots}
              narrativeState={narrativeState}
              activeShotId={activeShotId}
              onShotClick={onActiveShotChange}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
