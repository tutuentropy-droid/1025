import { useMemo } from 'react'
import type { Shot, MultiTrackState, TrackType, TrackItem } from '@/types'

interface MultiTrackEditorProps {
  multiTrack: MultiTrackState
  shots: Shot[]
  onChange: (mt: MultiTrackState) => void
  onChangeCommit: (mt: MultiTrackState) => void
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

const TRACK_META: Record<TrackType, { label: string; icon: string; color: string }> = {
  visual: { label: '画面', icon: '🎞️', color: '#f59e0b' },
  dialogue: { label: '对白', icon: '💬', color: '#60a5fa' },
  bgm: { label: '配乐', icon: '🎵', color: '#a78bfa' },
  sfx: { label: '音效', icon: '🔊', color: '#34d399' },
}

const TRACK_ORDER: TrackType[] = ['visual', 'dialogue', 'bgm', 'sfx']

export function MultiTrackEditor({
  multiTrack,
  shots,
  onChange: _onChange,
  onChangeCommit: _onChangeCommit,
  activeShotId,
  onActiveShotChange,
}: MultiTrackEditorProps) {
  const totalDuration = useMemo(() => {
    let max = 0
    for (const trackType of TRACK_ORDER) {
      for (const item of multiTrack[trackType]) {
        max = Math.max(max, item.startTime + item.duration)
      }
    }
    return Math.ceil(max + 1)
  }, [multiTrack])

  const pxPerSec = 30
  const trackWidth = totalDuration * pxPerSec
  const trackHeight = 56

  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl overflow-hidden">
      <div className="px-5 pt-5 pb-3 border-b border-white/5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="text-base font-serif font-medium text-white flex items-center gap-2">
            <span>🎛️</span>
            多轨编辑器
            <span className="text-xs text-film-gold font-normal">
              总时长约 {totalDuration}s
            </span>
          </h3>
          <p className="text-xs text-gray-500">
            点击轨道片段跳转到对应镜头
          </p>
        </div>
      </div>

      <div className="p-5">
        <div className="overflow-x-auto">
          <div
            className="relative"
            style={{ width: Math.max(trackWidth + 100, 100) as number, minWidth: '100%' }}
          >
            <div className="flex sticky left-0 z-10">
              <div className="w-24 flex-shrink-0" />
              <div className="flex-1 relative h-8 mb-2">
                {Array.from({ length: totalDuration + 1 }).map((_, i) => (
                  <div
                    key={i}
                    className="absolute top-0 text-[9px] text-gray-500"
                    style={{ left: i * pxPerSec }}
                  >
                    {i}s
                  </div>
                ))}
              </div>
            </div>

            {TRACK_ORDER.map((trackType) => {
              const meta = TRACK_META[trackType]
              const items = multiTrack[trackType]

              return (
                <div key={trackType} className="flex">
                  <div className="w-24 flex-shrink-0 pr-3 flex flex-col justify-center">
                    <div
                      className="flex items-center gap-1.5 text-xs font-medium"
                      style={{ color: meta.color }}
                    >
                      <span>{meta.icon}</span>
                      <span>{meta.label}</span>
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">
                      {items.length} 段
                    </div>
                  </div>

                  <div
                    className="relative rounded-lg bg-white/[0.02] border border-white/5 overflow-hidden"
                    style={{ width: trackWidth, height: trackHeight }}
                  >
                    {Array.from({ length: totalDuration }).map((_, i) => (
                      <div
                        key={`grid-${trackType}-${i}`}
                        className="absolute top-0 bottom-0 border-r border-white/5"
                        style={{ left: (i + 1) * pxPerSec }}
                      />
                    ))}

                    {items.map((item: TrackItem) => {
                      const shot = shots.find((s) => s.id === item.shotId)
                      const isActive = activeShotId === item.shotId

                      return (
                        <div
                          key={item.id}
                          onClick={() => shot && onActiveShotChange(shot.id)}
                          className={`absolute top-2 bottom-2 rounded-md cursor-pointer transition-all overflow-hidden group ${
                            isActive ? 'ring-2 ring-white/60 shadow-lg' : 'hover:brightness-110'
                          }`}
                          style={{
                            left: item.startTime * pxPerSec,
                            width: Math.max(item.duration * pxPerSec, 10),
                            backgroundColor: `${item.color}35`,
                            border: `1px solid ${item.color}70`,
                          }}
                          title={`${shot?.content ?? ''}\n时长: ${item.duration.toFixed(1)}s`}
                        >
                          <div
                            className="h-0.5 w-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <div className="px-2 py-1">
                            <div
                              className="text-[10px] font-medium truncate"
                              style={{ color: item.color }}
                            >
                              {item.content}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
