import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import type { MultiTrackState, TrackItem, TrackType, Shot } from '@/types'
import {
  moveTrackItem,
  resizeTrackItem,
  toggleTrackItemMute,
  toggleTrackItemLock,
} from '@/services/multiTrackGenerator'

interface MultiTrackEditorProps {
  multiTrack: MultiTrackState
  shots: Shot[]
  onChange: (mt: MultiTrackState) => void
  onChangeCommit?: (mt: MultiTrackState) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

const PIXELS_PER_SECOND = 16
const MIN_ITEM_WIDTH = 36
const TRACK_LANE_HEIGHT = 52
const LABEL_WIDTH = 80
const RESIZE_HANDLE = 7
const SNAP_THRESHOLD = 3

type DragMode = 'move' | 'resize-left' | 'resize-right' | null

interface DragInfo {
  mode: DragMode
  itemId: string
  trackType: TrackType
  startX: number
  startStartTime: number
  startDuration: number
  linkMode: boolean
}

const TRACK_META: { key: TrackType; label: string; icon: string; bgColor: string }[] = [
  { key: 'visual', label: '画面轨', icon: '🎬', bgColor: 'rgba(245,158,11,0.08)' },
  { key: 'dialogue', label: '对白轨', icon: '💬', bgColor: 'rgba(167,139,250,0.08)' },
  { key: 'bgm', label: 'BGM 轨', icon: '🎵', bgColor: 'rgba(52,211,153,0.08)' },
  { key: 'sfx', label: 'SFX 轨', icon: '🔊', bgColor: 'rgba(251,146,60,0.08)' },
]

export function MultiTrackEditor({
  multiTrack,
  shots,
  onChange,
  onChangeCommit,
  activeShotId,
  onActiveShotChange,
}: MultiTrackEditorProps) {
  const [drag, setDrag] = useState<DragInfo | null>(null)
  const [linkMode, setLinkMode] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const dragRef = useRef<DragInfo | null>(null)
  dragRef.current = drag

  const totalDuration = useMemo(() => {
    let max = 0
    for (const key of Object.keys(multiTrack) as TrackType[]) {
      for (const item of multiTrack[key]) {
        const end = item.startTime + item.duration
        if (end > max) max = end
      }
    }
    return max
  }, [multiTrack])

  const timelineWidth = useMemo(
    () => LABEL_WIDTH + Math.max(totalDuration * PIXELS_PER_SECOND, 400) + 40,
    [totalDuration],
  )

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    const ms = Math.floor((sec % 1) * 10)
    return `${m}:${String(s).padStart(2, '0')}.${ms}`
  }

  const tickMarks = useMemo(() => {
    const ticks: { time: number; major: boolean }[] = []
    const step = 5
    for (let t = 0; t <= totalDuration + step; t += step) {
      ticks.push({ time: t, major: t % 30 === 0 })
    }
    return ticks
  }, [totalDuration])

  const snapTime = useCallback((rawTime: number): number => {
    const step = 0.5
    const snapped = Math.round(rawTime / step) * step
    return Math.abs(snapped - rawTime) < SNAP_THRESHOLD / PIXELS_PER_SECOND ? snapped : rawTime
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const d = dragRef.current
      if (!d || !d.mode) return

      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        const dx = e.clientX - d.startX
        const deltaSec = dx / PIXELS_PER_SECOND

        if (d.mode === 'move') {
          const newStart = snapTime(Math.max(0, d.startStartTime + deltaSec))
          const moved = moveTrackItem(multiTrack, d.itemId, d.trackType, newStart - d.startStartTime, d.linkMode)
          onChange(moved)
        } else if (d.mode === 'resize-left') {
          const newStart = snapTime(Math.max(0, d.startStartTime + deltaSec))
          const deltaDur = d.startStartTime - newStart
          const newDur = d.startDuration + deltaDur
          if (newDur >= 0.5) {
            const moved = moveTrackItem(multiTrack, d.itemId, d.trackType, newStart - d.startStartTime, d.linkMode)
            const resized = resizeTrackItem(moved, d.itemId, d.trackType, newDur, d.linkMode)
            onChange(resized)
          }
        } else if (d.mode === 'resize-right') {
          const newDur = d.startDuration + deltaSec
          if (newDur >= 0.5) {
            const resized = resizeTrackItem(multiTrack, d.itemId, d.trackType, newDur, d.linkMode)
            onChange(resized)
          }
        }
      })
    },
    [multiTrack, onChange, snapTime],
  )

  const handleMouseUp = useCallback(() => {
    if (onChangeCommit && dragRef.current?.mode) {
      onChangeCommit(multiTrack)
    }
    setDrag(null)
  }, [onChangeCommit, multiTrack])

  useEffect(() => {
    if (drag?.mode) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      document.body.style.userSelect = 'none'
      document.body.style.cursor = drag.mode === 'move' ? 'grabbing' : 'ew-resize'
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
        document.body.style.userSelect = ''
        document.body.style.cursor = ''
      }
    }
  }, [drag?.mode, handleMouseMove, handleMouseUp])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const startMove = (e: React.MouseEvent, item: TrackItem, trackType: TrackType) => {
    if (e.button !== 0 || item.locked) return
    e.preventDefault()
    e.stopPropagation()
    onActiveShotChange(item.shotId)
    setDrag({
      mode: 'move',
      itemId: item.id,
      trackType,
      startX: e.clientX,
      startStartTime: item.startTime,
      startDuration: item.duration,
      linkMode,
    })
  }

  const startResize = (e: React.MouseEvent, item: TrackItem, trackType: TrackType, side: 'left' | 'right') => {
    if (e.button !== 0 || item.locked) return
    e.preventDefault()
    e.stopPropagation()
    setDrag({
      mode: side === 'left' ? 'resize-left' : 'resize-right',
      itemId: item.id,
      trackType,
      startX: e.clientX,
      startStartTime: item.startTime,
      startDuration: item.duration,
      linkMode,
    })
  }

  const getLinkedItems = (shotId: string): TrackItem[] => {
    const result: TrackItem[] = []
    for (const key of Object.keys(multiTrack) as TrackType[]) {
      for (const item of multiTrack[key]) {
        if (item.shotId === shotId) result.push(item)
      }
    }
    return result
  }

  const activeLinkedItems = activeShotId ? getLinkedItems(activeShotId) : []

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 flex items-center justify-between flex-wrap gap-3 border-b border-white/5">
        <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
          <span>🎛️</span>
          多轨电影编辑 Multi-Track Editor
        </h3>
        <div className="flex items-center gap-3 text-xs flex-wrap">
          <button
            onClick={() => setLinkMode(!linkMode)}
            className={`px-2.5 py-1 rounded-md border transition-all flex items-center gap-1.5 ${
              linkMode
                ? 'bg-film-gold/20 text-film-gold border-film-gold/30'
                : 'bg-white/5 text-gray-400 border-white/10'
            }`}
          >
            <span>{linkMode ? '🔗' : '🔓'}</span>
            {linkMode ? '联动模式' : '独立模式'}
          </button>
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="w-3 h-3 rounded bg-white/20 cursor-move" />
            <span>拖拽移动</span>
          </div>
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="w-1 h-3 rounded bg-film-gold cursor-ew-resize" />
            <span>调整长度</span>
          </div>
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="w-3 h-3 rounded border border-dashed border-film-gold/60" />
            <span>关联同步</span>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        className="overflow-x-auto overflow-y-visible px-2 pb-2"
        style={{ scrollbarWidth: 'thin' }}
      >
        <div
          className="relative select-none"
          style={{ width: timelineWidth, minHeight: TRACK_LANE_HEIGHT * 4 + 80 }}
        >
          <div
            className="absolute top-0 left-0 w-full"
            style={{ height: 28 }}
          >
            <div style={{ width: LABEL_WIDTH }} />
            <div
              className="absolute top-0 border-b border-white/5"
              style={{ left: LABEL_WIDTH, right: 0, height: 28 }}
            >
              {tickMarks.map((tick) => (
                <div
                  key={tick.time}
                  className="absolute top-0"
                  style={{ left: tick.time * PIXELS_PER_SECOND, height: 28 }}
                >
                  <div
                    className={tick.major ? 'bg-white/30 w-px' : 'bg-white/10 w-px'}
                    style={{ height: tick.major ? 14 : 7 }}
                  />
                  {tick.major && (
                    <span className="absolute left-1.5 top-0 text-[10px] text-gray-500 font-mono">
                      {formatTime(tick.time)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {activeLinkedItems.length >= 2 && (
            <svg
              className="absolute pointer-events-none z-0"
              style={{
                left: LABEL_WIDTH,
                top: 28,
                width: timelineWidth - LABEL_WIDTH,
                height: TRACK_LANE_HEIGHT * 4,
              }}
            >
              {activeLinkedItems.map((item, i) => {
                const trackIdx = TRACK_META.findIndex((t) => t.key === item.trackType)
                const x = item.startTime * PIXELS_PER_SECOND + (item.duration * PIXELS_PER_SECOND) / 2
                const y1 = trackIdx * TRACK_LANE_HEIGHT + TRACK_LANE_HEIGHT / 2
                return activeLinkedItems.slice(0, i).map((prev) => {
                  const prevTrackIdx = TRACK_META.findIndex((t) => t.key === prev.trackType)
                  const px = prev.startTime * PIXELS_PER_SECOND + (prev.duration * PIXELS_PER_SECOND) / 2
                  const py1 = prevTrackIdx * TRACK_LANE_HEIGHT + TRACK_LANE_HEIGHT / 2
                  return (
                    <line
                      key={`${item.id}-${prev.id}`}
                      x1={px}
                      y1={py1}
                      x2={x}
                      y2={y1}
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                      opacity="0.5"
                    />
                  )
                })
              })}
            </svg>
          )}

          {TRACK_META.map((meta, trackIdx) => {
            const trackItems = multiTrack[meta.key]
            const laneTop = 28 + trackIdx * TRACK_LANE_HEIGHT

            return (
              <div key={meta.key} className="absolute left-0 right-0" style={{ top: laneTop, height: TRACK_LANE_HEIGHT }}>
                <div
                  className="sticky left-0 z-20 h-full flex items-center justify-center gap-1 text-xs font-medium backdrop-blur border-r border-white/5"
                  style={{
                    width: LABEL_WIDTH,
                    position: 'sticky',
                    backgroundColor: meta.bgColor.replace('0.08', '0.6'),
                  }}
                >
                  <span>{meta.icon}</span>
                  <span className="text-white/80">{meta.label}</span>
                </div>

                <div
                  className="absolute left-0 right-0"
                  style={{ top: 0, height: TRACK_LANE_HEIGHT, backgroundColor: meta.bgColor }}
                >
                  <div
                    className="absolute left-0 right-0 border-b border-white/5"
                    style={{ top: TRACK_LANE_HEIGHT - 1 }}
                  />

                  {trackItems.map((item) => {
                    const xPx = LABEL_WIDTH + item.startTime * PIXELS_PER_SECOND
                    const widthPx = Math.max(item.duration * PIXELS_PER_SECOND, MIN_ITEM_WIDTH)
                    const isActive = activeShotId === item.shotId
                    const isDraggingThis = drag?.itemId === item.id
                    const shotIndex = shots.findIndex((s) => s.id === item.shotId)

                    return (
                      <div
                        key={item.id}
                        className={`absolute rounded-md overflow-hidden transition-shadow duration-75 ${
                          isDraggingThis ? 'opacity-80 shadow-2xl shadow-black/50 z-20' : ''
                        } ${isActive ? 'ring-2 ring-film-gold/70 z-10 shadow-lg shadow-film-gold/10' : 'hover:shadow-md hover:shadow-white/5'} ${item.locked ? 'cursor-not-allowed' : 'cursor-grab'} ${item.muted ? 'opacity-40' : ''}`}
                        style={{
                          left: xPx,
                          top: 4,
                          width: widthPx,
                          height: TRACK_LANE_HEIGHT - 8,
                          background: `linear-gradient(135deg, ${item.color}35 0%, ${item.color}15 100%)`,
                          borderLeft: `3px solid ${item.color}`,
                        }}
                        onMouseDown={(e) => startMove(e, item, meta.key)}
                        onClick={(e) => {
                          e.stopPropagation()
                          onActiveShotChange(isActive ? null : item.shotId)
                        }}
                      >
                        <div
                          className="absolute top-0 left-0 right-0 h-0.5"
                          style={{ backgroundColor: `${item.color}80` }}
                        />

                        <div className="h-full flex items-center px-2 gap-1.5">
                          <span
                            className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-black"
                            style={{ backgroundColor: `${item.color}90` }}
                          >
                            {shotIndex >= 0 ? shotIndex + 1 : '?'}
                          </span>
                          {widthPx > 70 && (
                            <div className="flex-1 min-w-0">
                              <div className="text-[10px] font-semibold text-white/90 truncate leading-tight">
                                {item.content.slice(0, Math.floor(widthPx / 8))}
                              </div>
                              {widthPx > 130 && meta.key === 'dialogue' && (
                                <div className="text-[8px] text-white/50 truncate leading-tight">
                                  {item.content.slice(0, Math.floor(widthPx / 6))}
                                </div>
                              )}
                            </div>
                          )}
                          {widthPx > 90 && (
                            <span className="flex-shrink-0 text-[9px] text-white/60 font-mono bg-black/20 px-1 py-0.5 rounded">
                              {item.duration.toFixed(1)}s
                            </span>
                          )}

                          <div className="flex-shrink-0 flex gap-0.5">
                            <button
                              className="w-4 h-4 rounded text-[8px] flex items-center justify-center hover:bg-white/20 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation()
                                onChange(toggleTrackItemMute(multiTrack, item.id, meta.key))
                              }}
                              title={item.muted ? '取消静音' : '静音'}
                            >
                              {item.muted ? '🔇' : '🔈'}
                            </button>
                            <button
                              className="w-4 h-4 rounded text-[8px] flex items-center justify-center hover:bg-white/20 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation()
                                onChange(toggleTrackItemLock(multiTrack, item.id, meta.key))
                              }}
                              title={item.locked ? '解锁' : '锁定'}
                            >
                              {item.locked ? '🔒' : '🔓'}
                            </button>
                          </div>
                        </div>

                        {!item.locked && (
                          <>
                            <div
                              className="absolute top-0 left-0 bottom-0 cursor-ew-resize z-10 group"
                              style={{ width: RESIZE_HANDLE }}
                              onMouseDown={(e) => startResize(e, item, meta.key, 'left')}
                            >
                              <div className="absolute top-1/2 left-0.5 -translate-y-1/2 w-0.5 h-5 bg-white/0 group-hover:bg-white/50 transition-colors rounded" />
                            </div>
                            <div
                              className="absolute top-0 right-0 bottom-0 cursor-ew-resize z-10 group"
                              style={{ width: RESIZE_HANDLE }}
                              onMouseDown={(e) => startResize(e, item, meta.key, 'right')}
                            >
                              <div className="absolute top-1/2 right-0.5 -translate-y-1/2 w-0.5 h-5 bg-white/0 group-hover:bg-white/50 transition-colors rounded" />
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}

          <div className="absolute bottom-0 left-0 right-0 h-8 flex items-end px-2 pb-1 border-t border-white/5 text-[10px] text-gray-500">
            <div style={{ width: LABEL_WIDTH }} />
            <div className="flex-1 flex items-center justify-between">
              <span>
                提示: 🔗联动模式拖动画面轨可同步移动关联轨道 · 🔓独立模式仅移动当前片段 · 边缘拖拽调整时长
              </span>
              <span className="font-mono text-film-gold/70">
                {shots.length} 镜头 / {formatTime(totalDuration)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
