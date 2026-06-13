import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import type { Shot, Storyboard } from '@/types'
import { EMOTIONS } from '@/data/emotions'
import { getColorSchemeByType } from '@/data/colorSchemes'

export type DragMode = 'reorder' | 'resize-left' | 'resize-right' | 'intensity' | null

export interface DragState {
  mode: DragMode
  shotId: string | null
  startX: number
  startY: number
  startIndex: number
  startDuration: number
  startIntensity: number
  overIndex: number | null
}

interface StoryTimelineProps {
  storyboard: Storyboard
  onChange: (updated: Storyboard) => void
  onChangeCommit?: (updated: Storyboard) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
  onDeleteShot: (id: string) => void
  onRegenerateShot: (id: string) => void
}

const PIXELS_PER_SECOND = 14
const MIN_SHOT_WIDTH = 40
const TRACK_HEIGHT = 76
const INTENSITY_TRACK_HEIGHT = 100
const LEFT_PADDING = 70
const RESIZE_HANDLE_WIDTH = 8

export function StoryTimeline({
  storyboard,
  onChange,
  onChangeCommit,
  activeShotId,
  onActiveShotChange,
  onDeleteShot,
  onRegenerateShot,
}: StoryTimelineProps) {
  const { shots } = storyboard
  const [drag, setDrag] = useState<DragState>({
    mode: null,
    shotId: null,
    startX: 0,
    startY: 0,
    startIndex: 0,
    startDuration: 0,
    startIntensity: 0,
    overIndex: null,
  })
  const [previewWidth, setPreviewWidth] = useState<number>(0)

  const timelineRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const dragRef = useRef<DragState>(drag)
  dragRef.current = drag

  const totalDuration = useMemo(
    () => shots.reduce((sum, s) => sum + s.duration, 0),
    [shots],
  )

  const shotOffsets = useMemo(() => {
    const offsets: number[] = []
    let acc = 0
    for (const s of shots) {
      offsets.push(acc)
      acc += s.duration
    }
    return offsets
  }, [shots])

  const timelineWidth = useMemo(
    () => LEFT_PADDING + Math.max(totalDuration * PIXELS_PER_SECOND, 400) + 40,
    [totalDuration],
  )

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${String(s).padStart(2, '0')}`
  }

  const updateDurationLocal = useCallback(
    (shotId: string, newDuration: number) => {
      const safe = Math.max(1, Math.min(60, Math.round(newDuration)))
      const newShots = shots.map((sh) => (sh.id === shotId ? { ...sh, duration: safe } : sh))
      onChange({ ...storyboard, shots: newShots, createdAt: new Date() })
    },
    [shots, storyboard, onChange],
  )

  const updateIntensityLocal = useCallback(
    (shotId: string, newIntensity: number) => {
      const safe = Math.max(0, Math.min(100, Math.round(newIntensity)))
      const newShots = shots.map((sh) =>
        sh.id === shotId ? { ...sh, emotionIntensity: safe } : sh,
      )
      onChange({ ...storyboard, shots: newShots, createdAt: new Date() })
    },
    [shots, storyboard, onChange],
  )

  const getIndexFromX = useCallback(
    (clientX: number): number => {
      if (!timelineRef.current) return shots.length - 1
      const rect = timelineRef.current.getBoundingClientRect()
      const relX = clientX - rect.left - LEFT_PADDING + timelineRef.current.scrollLeft
      let acc = 0
      for (let i = 0; i < shots.length; i++) {
        const start = acc * PIXELS_PER_SECOND
        const end = start + shots[i].duration * PIXELS_PER_SECOND
        const mid = (start + end) / 2
        if (relX < mid) return i
        acc += shots[i].duration
      }
      return shots.length - 1
    },
    [shots],
  )

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const d = dragRef.current
      if (!d.mode || !d.shotId) return

      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        const shot = shots.find((s) => s.id === d.shotId)
        if (!shot) return

        if (d.mode === 'reorder') {
          const overIdx = getIndexFromX(e.clientX)
          if (overIdx !== d.overIndex) {
            setDrag((prev) => ({ ...prev, overIndex: overIdx }))
          }
        } else if (d.mode === 'resize-left' || d.mode === 'resize-right') {
          const dx = e.clientX - d.startX
          const deltaSec = dx / PIXELS_PER_SECOND
          let newDur = d.startDuration
          if (d.mode === 'resize-right') {
            newDur = d.startDuration + deltaSec
          } else {
            newDur = d.startDuration - deltaSec
          }
          const minDur = Math.ceil(MIN_SHOT_WIDTH / PIXELS_PER_SECOND)
          const clamped = Math.max(minDur, Math.min(60, newDur))
          setPreviewWidth(Math.max(MIN_SHOT_WIDTH, clamped * PIXELS_PER_SECOND))
          updateDurationLocal(d.shotId!, clamped)
        } else if (d.mode === 'intensity') {
          if (!timelineRef.current) return
          const rect = timelineRef.current.getBoundingClientRect()
          const trackTop = rect.top + TRACK_HEIGHT + 20
          const relY = e.clientY - trackTop
          const rawIntensity = 100 - (relY / INTENSITY_TRACK_HEIGHT) * 100
          const clamped = Math.max(0, Math.min(100, rawIntensity))
          updateIntensityLocal(d.shotId!, clamped)
        }
      })
    },
    [shots, getIndexFromX, updateDurationLocal, updateIntensityLocal],
  )

  const handleMouseUp = useCallback(() => {
    const d = dragRef.current
    let finalStoryboard = storyboard

    if (d.mode === 'reorder' && d.shotId !== null && d.overIndex !== null && d.overIndex !== d.startIndex) {
      const from = d.startIndex
      const to = d.overIndex
      if (from !== to && from >= 0 && to >= 0 && from < shots.length && to < shots.length) {
        const newShots = [...shots]
        const [moved] = newShots.splice(from, 1)
        newShots.splice(to, 0, moved)
        const reindexed = newShots.map((sh, i) => ({ ...sh, index: i }))
        finalStoryboard = { ...storyboard, shots: reindexed, createdAt: new Date() }
        onChange(finalStoryboard)
      }
    }

    if (onChangeCommit && d.mode !== null) {
      if (d.mode === 'resize-left' || d.mode === 'resize-right' || d.mode === 'intensity') {
        onChangeCommit(storyboard)
      } else if (d.mode === 'reorder') {
        onChangeCommit(finalStoryboard)
      }
    }

    setDrag({
      mode: null,
      shotId: null,
      startX: 0,
      startY: 0,
      startIndex: 0,
      startDuration: 0,
      startIntensity: 0,
      overIndex: null,
    })
    setPreviewWidth(0)
  }, [onChange, onChangeCommit, storyboard, shots])

  useEffect(() => {
    if (drag.mode !== null) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      document.body.style.userSelect = 'none'
      document.body.style.cursor = drag.mode === 'intensity' ? 'ns-resize' : 'grabbing'
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
        document.body.style.userSelect = ''
        document.body.style.cursor = ''
      }
    }
  }, [drag.mode, handleMouseMove, handleMouseUp])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const startReorder = (e: React.MouseEvent, shot: Shot, index: number) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    setPreviewWidth(shot.duration * PIXELS_PER_SECOND)
    onActiveShotChange(shot.id)
    setDrag({
      mode: 'reorder',
      shotId: shot.id,
      startX: e.clientX,
      startY: e.clientY,
      startIndex: index,
      startDuration: shot.duration,
      startIntensity: shot.emotionIntensity,
      overIndex: index,
    })
  }

  const startResize = (e: React.MouseEvent, shot: Shot, side: 'left' | 'right') => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    setDrag({
      mode: side === 'left' ? 'resize-left' : 'resize-right',
      shotId: shot.id,
      startX: e.clientX,
      startY: e.clientY,
      startIndex: shot.index,
      startDuration: shot.duration,
      startIntensity: shot.emotionIntensity,
      overIndex: null,
    })
  }

  const startIntensityDrag = (e: React.MouseEvent, shot: Shot) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    setDrag({
      mode: 'intensity',
      shotId: shot.id,
      startX: e.clientX,
      startY: e.clientY,
      startIndex: shot.index,
      startDuration: shot.duration,
      startIntensity: shot.emotionIntensity,
      overIndex: null,
    })
  }

  const tickMarks = useMemo(() => {
    const ticks: { time: number; major: boolean }[] = []
    const step = 5
    for (let t = 0; t <= totalDuration + step; t += step) {
      ticks.push({ time: t, major: t % 30 === 0 })
    }
    return ticks
  }, [totalDuration])

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 flex items-center justify-between flex-wrap gap-3 border-b border-white/5">
        <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
          <span>🎬</span>
          故事时间轴 Story Timeline
        </h3>
        <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-white/20 cursor-move" />
            <span>拖拽排序</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-3 rounded bg-film-gold cursor-ew-resize" />
            <span>调整长度</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-gradient-to-t from-red-500 to-yellow-400 cursor-ns-resize" />
            <span>情绪强度</span>
          </div>
        </div>
      </div>

      <div
        ref={timelineRef}
        className="overflow-x-auto overflow-y-visible px-2 pb-2"
        style={{ scrollbarWidth: 'thin' }}
      >
        <div
          className="relative select-none"
          style={{ width: timelineWidth, minHeight: TRACK_HEIGHT + INTENSITY_TRACK_HEIGHT + 80 }}
        >
          <div className="absolute top-0 left-0 w-full" style={{ height: TRACK_HEIGHT }}>
            <div
              className="sticky left-0 z-20 h-full flex items-center justify-end pr-3 text-xs text-gray-500 font-medium bg-film-indigo/60 backdrop-blur"
              style={{ width: LEFT_PADDING, position: 'sticky' }}
            >
              时间轴
            </div>

            <div
              className="absolute top-0 border-b border-white/5"
              style={{ left: LEFT_PADDING, right: 0, height: TRACK_HEIGHT / 2 }}
            >
              {tickMarks.map((tick) => (
                <div
                  key={tick.time}
                  className="absolute top-0"
                  style={{ left: tick.time * PIXELS_PER_SECOND, height: TRACK_HEIGHT / 2 }}
                >
                  <div
                    className={`${tick.major ? 'bg-white/30 w-px' : 'bg-white/10 w-px'}`}
                    style={{ height: tick.major ? 18 : 9 }}
                  />
                  {tick.major && (
                    <span className="absolute left-1.5 top-0 text-[10px] text-gray-500 font-mono">
                      {formatTime(tick.time)}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {shots.map((shot, index) => {
              const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
              const colorScheme = getColorSchemeByType(shot.colorScheme)
              const xPx = LEFT_PADDING + shotOffsets[index] * PIXELS_PER_SECOND
              const widthPx = Math.max(shot.duration * PIXELS_PER_SECOND, MIN_SHOT_WIDTH)
              const isActive = activeShotId === shot.id
              const isDraggingThis = drag.mode === 'reorder' && drag.shotId === shot.id
              const isOverDropTarget = drag.mode === 'reorder' && drag.overIndex === index && drag.shotId !== shot.id
              const y = TRACK_HEIGHT / 2 + 2

              return (
                <div key={shot.id}>
                  {isOverDropTarget && (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 z-10 rounded-lg border-2 border-dashed border-film-gold/70 bg-film-gold/5 pointer-events-none animate-pulse"
                      style={{
                        left: xPx - 4,
                        width: widthPx + 8,
                        height: TRACK_HEIGHT / 2 - 8,
                      }}
                    />
                  )}

                  <div
                    className={`absolute rounded-lg overflow-hidden transition-all duration-100 ${
                      isDraggingThis ? 'opacity-40 scale-[0.98]' : ''
                    } ${isActive ? 'ring-2 ring-film-gold ring-offset-1 ring-offset-film-indigo shadow-lg shadow-film-gold/20 z-10' : 'hover:shadow-md hover:shadow-white/5'}`}
                    style={{
                      left: xPx,
                      top: y,
                      width: widthPx,
                      height: TRACK_HEIGHT / 2 - 8,
                      background: `linear-gradient(135deg, ${emotion?.color}30 0%, ${colorScheme.colors[0]}40 100%)`,
                      borderLeft: `3px solid ${emotion?.color}`,
                      cursor: 'grab',
                    }}
                    onMouseDown={(e) => startReorder(e, shot, index)}
                    onClick={(e) => {
                      e.stopPropagation()
                      onActiveShotChange(isActive ? null : shot.id)
                    }}
                  >
                    <div
                      className="absolute top-0 left-0 right-0 h-0.5"
                      style={{
                        background: `linear-gradient(90deg, ${colorScheme.colors.join(', ')})`,
                      }}
                    />

                    <div className="h-full flex items-center px-2.5 gap-2">
                      <span
                        className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-black"
                        style={{ backgroundColor: emotion?.color }}
                      >
                        {index + 1}
                      </span>
                      {widthPx > 80 && (
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-semibold text-white truncate leading-tight">
                            {shot.emotionLabel}
                          </div>
                          {widthPx > 140 && (
                            <div className="text-[9px] text-white/60 truncate leading-tight">
                              {shot.content.slice(0, Math.floor(widthPx / 9))}
                            </div>
                          )}
                        </div>
                      )}
                      {widthPx > 110 && (
                        <span className="flex-shrink-0 text-[10px] text-white/70 font-mono bg-black/20 px-1.5 py-0.5 rounded">
                          {shot.duration}s
                        </span>
                      )}
                    </div>

                    <div
                      className="absolute top-0 left-0 bottom-0 cursor-ew-resize z-10 group"
                      style={{ width: RESIZE_HANDLE_WIDTH }}
                      onMouseDown={(e) => startResize(e, shot, 'left')}
                    >
                      <div className="absolute top-1/2 left-1 -translate-y-1/2 w-0.5 h-6 bg-white/0 group-hover:bg-white/50 transition-colors rounded" />
                    </div>

                    <div
                      className="absolute top-0 right-0 bottom-0 cursor-ew-resize z-10 group"
                      style={{ width: RESIZE_HANDLE_WIDTH }}
                      onMouseDown={(e) => startResize(e, shot, 'right')}
                    >
                      <div className="absolute top-1/2 right-1 -translate-y-1/2 w-0.5 h-6 bg-white/0 group-hover:bg-white/50 transition-colors rounded" />
                    </div>

                    {isActive && (
                      <div className="absolute -top-10 right-0 flex gap-1 z-20 animate-fade-in">
                        <button
                          className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 border border-white/10 hover:border-white/20 text-xs text-white/80 hover:text-white transition-all flex items-center justify-center"
                          title="重新生成"
                          onClick={(e) => {
                            e.stopPropagation()
                            onRegenerateShot(shot.id)
                          }}
                        >
                          🔄
                        </button>
                        <button
                          className="w-7 h-7 rounded-md bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 hover:border-red-500/50 text-xs text-red-300 hover:text-red-200 transition-all flex items-center justify-center"
                          title="删除镜头"
                          onClick={(e) => {
                            e.stopPropagation()
                            onDeleteShot(shot.id)
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}

            {drag.mode === 'reorder' && drag.shotId && (
              <div
                className="absolute z-30 pointer-events-none opacity-90 rounded-lg shadow-2xl shadow-black/50 border-2 border-film-gold/60"
                style={{
                  left: LEFT_PADDING + shotOffsets[drag.startIndex] * PIXELS_PER_SECOND,
                  top: TRACK_HEIGHT / 2 + 2,
                  width: previewWidth,
                  height: TRACK_HEIGHT / 2 - 8,
                  transform: `translateX(${(drag.overIndex ?? drag.startIndex) - drag.startIndex > 0 ? (drag.overIndex! - drag.startIndex) * 15 : (drag.overIndex! - drag.startIndex) * 15}px) translateY(-2px) rotate(1deg)`,
                  background: shots.find((s) => s.id === drag.shotId)
                    ? `linear-gradient(135deg, ${EMOTIONS.find((e) => e.type === shots.find((s) => s.id === drag.shotId)!.emotion)?.color}50 0%, #f59e0b50 100%)`
                    : '',
                }}
              >
                <div className="h-full flex items-center px-3 gap-2 text-xs text-white font-semibold">
                  ⇄ 移动到 #{(drag.overIndex ?? drag.startIndex) + 1}
                </div>
              </div>
            )}
          </div>

          <div
            className="absolute left-0 right-0"
            style={{ top: TRACK_HEIGHT + 20, height: INTENSITY_TRACK_HEIGHT + 40 }}
          >
            <div
              className="sticky left-0 z-20 h-full flex items-start justify-end pr-3 text-xs text-gray-500 font-medium bg-film-indigo/60 backdrop-blur pt-6"
              style={{ width: LEFT_PADDING, position: 'sticky' }}
            >
              <div className="flex flex-col items-end gap-2">
                <span className="text-white/60">100%</span>
                <span className="text-white/30">情绪</span>
                <span className="text-white/20">0%</span>
              </div>
            </div>

            <div
              className="absolute"
              style={{
                left: LEFT_PADDING,
                right: 0,
                top: 0,
                height: INTENSITY_TRACK_HEIGHT,
              }}
            >
              {[0, 25, 50, 75, 100].map((v) => (
                <div
                  key={v}
                  className="absolute left-0 right-0 border-t border-dashed"
                  style={{
                    top: INTENSITY_TRACK_HEIGHT - (v / 100) * INTENSITY_TRACK_HEIGHT,
                    borderColor: v === 50 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)',
                  }}
                />
              ))}

              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
                viewBox={`0 0 ${Math.max(totalDuration * PIXELS_PER_SECOND, 1)} ${INTENSITY_TRACK_HEIGHT}`}
              >
                <defs>
                  <linearGradient id="intensityAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.05" />
                  </linearGradient>
                </defs>
                {shots.length >= 2 && (
                  <>
                    <path
                      d={`M ${shots.map((s, i) => {
                        const cx = (shotOffsets[i] + s.duration / 2) * PIXELS_PER_SECOND
                        const cy = INTENSITY_TRACK_HEIGHT - (s.emotionIntensity / 100) * INTENSITY_TRACK_HEIGHT
                        return `${cx} ${cy}`
                      }).join(' L ')} L ${(totalDuration) * PIXELS_PER_SECOND} ${INTENSITY_TRACK_HEIGHT} L 0 ${INTENSITY_TRACK_HEIGHT} Z`}
                      fill="url(#intensityAreaGrad)"
                    />
                    <path
                      d={`M ${shots.map((s, i) => {
                        const cx = (shotOffsets[i] + s.duration / 2) * PIXELS_PER_SECOND
                        const cy = INTENSITY_TRACK_HEIGHT - (s.emotionIntensity / 100) * INTENSITY_TRACK_HEIGHT
                        return `${cx} ${cy}`
                      }).join(' L ')}`}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}
              </svg>

              {shots.map((shot, index) => {
                const emotion = EMOTIONS.find((e) => e.type === shot.emotion)
                const cx = LEFT_PADDING + (shotOffsets[index] + shot.duration / 2) * PIXELS_PER_SECOND
                const cy = INTENSITY_TRACK_HEIGHT - (shot.emotionIntensity / 100) * INTENSITY_TRACK_HEIGHT
                const isActive = activeShotId === shot.id
                const isDraggingThis = drag.mode === 'intensity' && drag.shotId === shot.id

                return (
                  <div key={shot.id}>
                    <svg
                      className="absolute pointer-events-none"
                      style={{
                        left: cx - 1,
                        top: 0,
                        width: 2,
                        height: INTENSITY_TRACK_HEIGHT,
                      }}
                    >
                      <line
                        x1="1"
                        y1={cy}
                        x2="1"
                        y2={INTENSITY_TRACK_HEIGHT - (TRACK_HEIGHT / 2 - 8) / 2 + TRACK_HEIGHT / 2 + 2 - INTENSITY_TRACK_HEIGHT + TRACK_HEIGHT + 20}
                        stroke={emotion?.color ?? '#fff'}
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        opacity="0.35"
                      />
                    </svg>

                    <div
                      className={`absolute z-10 rounded-full cursor-ns-resize transition-all ${
                        isDraggingThis ? 'scale-150' : isActive ? 'scale-125' : 'hover:scale-110'
                      }`}
                      style={{
                        left: cx - 9,
                        top: cy - 9,
                        width: 18,
                        height: 18,
                        background: `radial-gradient(circle at 30% 30%, ${emotion?.color ?? '#fbbf24'} 0%, ${emotion?.color ?? '#fbbf24'}80 100%)`,
                        border: `2px solid ${isActive ? '#fff' : 'rgba(255,255,255,0.7)'}`,
                        boxShadow: isDraggingThis || isActive
                          ? `0 0 20px ${emotion?.color ?? '#fbbf24'}80`
                          : `0 2px 8px rgba(0,0,0,0.3)`,
                      }}
                      onMouseDown={(e) => startIntensityDrag(e, shot)}
                      onClick={(e) => {
                        e.stopPropagation()
                        onActiveShotChange(isActive ? null : shot.id)
                      }}
                      title={`镜头${index + 1}: ${shot.emotionLabel} ${shot.emotionIntensity}%`}
                    />

                    {(isActive || isDraggingThis) && (
                      <div
                        className="absolute z-20 px-2 py-1 rounded text-[10px] font-semibold whitespace-nowrap pointer-events-none animate-fade-in"
                        style={{
                          left: cx + 12,
                          top: cy - 18,
                          backgroundColor: 'rgba(15,23,42,0.95)',
                          color: emotion?.color ?? '#fbbf24',
                          border: `1px solid ${emotion?.color ?? '#fbbf24'}40`,
                        }}
                      >
                        {shot.emotionLabel} {shot.emotionIntensity}%
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-8 flex items-end px-2 pb-1 border-t border-white/5 text-[10px] text-gray-500">
            <div style={{ width: LEFT_PADDING }} />
            <div className="flex-1 flex items-center justify-between">
              <span>提示: 拖拽镜头调整顺序 · 左右边缘调整时长 · 圆点上下拖动调整情绪强度</span>
              <span className="font-mono text-film-gold/70">共 {shots.length} 镜头 / {formatTime(totalDuration)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
