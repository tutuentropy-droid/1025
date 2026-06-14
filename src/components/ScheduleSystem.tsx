import { useState, useEffect, useCallback, useMemo } from 'react'
import type {
  Shot,
  ShotScheduleInfo,
  ScheduleDay,
  ScheduledShot,
  Actor,
  Location,
  Equipment,
  ScheduleConstraint,
  ResourceConflict,
  TeamMember,
  ExportOption,
} from '@/types'
import {
  generateShotScheduleInfo,
  generateSchedule,
  detectConflicts,
  reorderShotInDay,
  moveShotToDay,
  getResourceUtilization,
  assignTeamMembersToShots,
  getCrossCityShootingInfo,
} from '@/services/schedulePlanner'
import {
  exportScheduleToCSV,
  exportTeamRosterToCSV,
  downloadCSV,
  generateScheduleSummary,
  generateDailyCallSheet,
} from '@/services/scheduleExport'
import {
  DEFAULT_ACTORS,
  DEFAULT_LOCATIONS,
  DEFAULT_EQUIPMENT,
  DEFAULT_CONSTRAINTS,
  DEFAULT_TEAM_MEMBERS,
  WEATHER_ICONS,
  WEATHER_LABELS,
} from '@/data/scheduleResources'

interface ScheduleSystemProps {
  shots: Shot[]
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
}

type ViewMode = 'list' | 'calendar' | 'team' | 'resources'

export function ScheduleSystem({ shots, activeShotId, onActiveShotChange }: ScheduleSystemProps) {
  const [actors, setActors] = useState<Actor[]>(DEFAULT_ACTORS)
  const [locations, setLocations] = useState<Location[]>(DEFAULT_LOCATIONS)
  const [equipment, setEquipment] = useState<Equipment[]>(DEFAULT_EQUIPMENT)
  const [constraints, setConstraints] = useState<ScheduleConstraint>(DEFAULT_CONSTRAINTS)
  const [scheduleDays, setScheduleDays] = useState<ScheduleDay[]>([])
  const [conflicts, setConflicts] = useState<ResourceConflict[]>([])
  const [, setShotInfos] = useState<ShotScheduleInfo[]>([])
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(DEFAULT_TEAM_MEMBERS)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [draggedShot, setDraggedShot] = useState<{ shot: ScheduledShot; fromDate: string; fromIndex: number } | null>(null)
  const [dragOverDate, setDragOverDate] = useState<string | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const summary = useMemo(
    () => generateScheduleSummary(scheduleDays, locations),
    [scheduleDays, locations],
  )

  const crossCityInfo = useMemo(
    () => getCrossCityShootingInfo(scheduleDays, locations),
    [scheduleDays, locations],
  )

  useEffect(() => {
    if (shots.length > 0) {
      const infos = generateShotScheduleInfo(shots, actors, locations, equipment)
      setShotInfos(infos)
    }
  }, [shots.length])

  const handleGenerateSchedule = useCallback(() => {
    setIsGenerating(true)

    setTimeout(() => {
      const infos = generateShotScheduleInfo(shots, actors, locations, equipment)
      setShotInfos(infos)

      const result = generateSchedule(infos, actors, locations, equipment, constraints)
      setScheduleDays(result.scheduleDays)
      setConflicts(result.conflicts)

      if (result.scheduleDays.length > 0) {
        setSelectedDate(result.scheduleDays[0].date)
      }

      const updatedTeam = assignTeamMembersToShots(result.scheduleDays, teamMembers)
      setTeamMembers(updatedTeam)

      setIsGenerating(false)
    }, 800)
  }, [shots, actors, locations, equipment, constraints, teamMembers])

  const handleDragStart = useCallback((shot: ScheduledShot, date: string, index: number) => {
    setDraggedShot({ shot, fromDate: date, fromIndex: index })
  }, [])

  const handleDragEnd = useCallback(() => {
    setDraggedShot(null)
    setDragOverDate(null)
    setDragOverIndex(null)
  }, [])

  const handleDragOverDay = useCallback((e: React.DragEvent, date: string) => {
    e.preventDefault()
    setDragOverDate(date)
  }, [])

  const handleDropOnDay = useCallback((toDate: string, toIndex: number) => {
    if (!draggedShot) return

    const { shot, fromDate, fromIndex } = draggedShot

    if (fromDate === toDate) {
      const newDays = reorderShotInDay(scheduleDays, fromDate, fromIndex, toIndex, constraints)
      setScheduleDays(newDays)
      const newConflicts = detectConflicts(newDays, actors, locations, equipment)
      setConflicts(newConflicts)
    } else {
      const newDays = moveShotToDay(scheduleDays, shot.shotId, fromDate, toDate, toIndex, constraints, locations)
      setScheduleDays(newDays)
      const newConflicts = detectConflicts(newDays, actors, locations, equipment)
      setConflicts(newConflicts)
    }

    handleDragEnd()
  }, [draggedShot, scheduleDays, constraints, actors, locations, equipment, handleDragEnd])

  const handleExport = useCallback((options: ExportOption) => {
    const csvContent = exportScheduleToCSV(scheduleDays, actors, locations, equipment, teamMembers, options)
    downloadCSV(csvContent, `拍摄计划表_${constraints.startDate}_${constraints.endDate}.csv`)
  }, [scheduleDays, actors, locations, equipment, teamMembers, constraints])

  const handleExportTeamRoster = useCallback(() => {
    const csvContent = exportTeamRosterToCSV(teamMembers, scheduleDays)
    downloadCSV(csvContent, '团队人员名单.csv')
  }, [teamMembers, scheduleDays])

  const handleDownloadCallSheet = useCallback((day: ScheduleDay) => {
    const content = generateDailyCallSheet(day, actors, locations, teamMembers)
    downloadCSV(content, `通告单_${day.date}.csv`)
  }, [actors, locations, teamMembers])

  const selectedDay = useMemo(
    () => scheduleDays.find((d) => d.date === selectedDate),
    [scheduleDays, selectedDate],
  )

  const shootingDays = useMemo(
    () => scheduleDays.filter((d) => d.shots.length > 0),
    [scheduleDays],
  )

  return (
    <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="text-lg font-bold text-film-gold flex items-center gap-2">
              <span>📅</span>
              拍摄计划自动排程
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              根据演员档期、地点、天气、时间需求智能生成拍摄计划
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 border border-white/10">
              {([
                { k: 'list', label: '📋 列表', icon: '📋' },
                { k: 'calendar', label: '🗓️ 日历', icon: '🗓️' },
                { k: 'resources', label: '📊 资源', icon: '📊' },
                { k: 'team', label: '👥 团队', icon: '👥' },
              ] as const).map((opt) => (
                <button
                  key={opt.k}
                  onClick={() => setViewMode(opt.k)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                    viewMode === opt.k
                      ? 'bg-film-gold/20 text-film-gold border border-film-gold/30'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowSettings(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 text-gray-200 transition-all flex items-center gap-1.5"
            >
              ⚙️ 设置
            </button>

            <button
              onClick={() => setShowExportModal(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 text-gray-200 transition-all flex items-center gap-1.5"
            >
              📤 导出
            </button>

            <button
              onClick={handleGenerateSchedule}
              disabled={isGenerating || shots.length === 0}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                isGenerating || shots.length === 0
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-film-gold text-film-indigo hover:bg-film-gold-light'
              }`}
            >
              {isGenerating ? '⏳ 生成中...' : '✨ 自动排程'}
            </button>
          </div>
        </div>

        {scheduleDays.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <div className="text-2xl font-bold text-film-gold">{summary.shootingDays}</div>
              <div className="text-xs text-gray-400">拍摄天数</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <div className="text-2xl font-bold text-white">{summary.totalShots}</div>
              <div className="text-xs text-gray-400">总场数</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <div className="text-2xl font-bold text-green-400">{summary.totalHours}h</div>
              <div className="text-xs text-gray-400">总工时</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
              <div className="text-2xl font-bold text-purple-400">{conflicts.length}</div>
              <div className="text-xs text-gray-400">资源冲突</div>
            </div>
          </div>
        )}

        {conflicts.length > 0 && (
          <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
            <div className="flex items-center gap-2 text-red-400 text-sm font-medium mb-2">
              <span>⚠️</span>
              检测到 {conflicts.length} 个资源冲突
            </div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {conflicts.slice(0, 3).map((conflict, idx) => (
                <div key={idx} className="text-xs text-gray-300 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${conflict.severity === 'error' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                  {conflict.description}
                </div>
              ))}
              {conflicts.length > 3 && (
                <div className="text-xs text-gray-500">还有 {conflicts.length - 3} 个冲突...</div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-4">
        {scheduleDays.length === 0 ? (
          <EmptyScheduleState onGenerate={handleGenerateSchedule} isGenerating={isGenerating} />
        ) : (
          <>
            {viewMode === 'list' && (
              <ListView
                scheduleDays={scheduleDays}
                shootingDays={shootingDays}
                selectedDate={selectedDate}
                selectedDay={selectedDay}
                onSelectDate={setSelectedDate}
                actors={actors}
                locations={locations}
                equipment={equipment}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragOverDay={handleDragOverDay}
                onDropOnDay={handleDropOnDay}
                dragOverDate={dragOverDate}
                dragOverIndex={dragOverIndex}
                setDragOverIndex={setDragOverIndex}
                draggedShot={draggedShot}
                activeShotId={activeShotId}
                onActiveShotChange={onActiveShotChange}
                onDownloadCallSheet={handleDownloadCallSheet}
                crossCityInfo={crossCityInfo}
                conflicts={conflicts}
              />
            )}

            {viewMode === 'calendar' && (
              <CalendarView
                scheduleDays={scheduleDays}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                locations={locations}
                constraints={constraints}
                conflicts={conflicts}
              />
            )}

            {viewMode === 'resources' && (
              <ResourceView
                scheduleDays={scheduleDays}
                actors={actors}
                locations={locations}
                equipment={equipment}
              />
            )}

            {viewMode === 'team' && (
              <TeamView
                teamMembers={teamMembers}
                onExportRoster={handleExportTeamRoster}
                actors={actors}
              />
            )}
          </>
        )}
      </div>

      {showExportModal && (
        <ExportModal
          onClose={() => setShowExportModal(false)}
          onExport={handleExport}
          onExportTeam={handleExportTeamRoster}
        />
      )}

      {showSettings && (
        <SettingsModal
          constraints={constraints}
          onConstraintsChange={setConstraints}
          actors={actors}
          onActorsChange={setActors}
          locations={locations}
          onLocationsChange={setLocations}
          equipment={equipment}
          onEquipmentChange={setEquipment}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}

function EmptyScheduleState({ onGenerate, isGenerating }: { onGenerate: () => void; isGenerating: boolean }) {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">📅</div>
      <h4 className="text-xl font-bold text-white mb-2">还没有拍摄计划</h4>
      <p className="text-gray-400 text-sm mb-6 max-w-md mx-auto">
        点击"自动排程"按钮，系统将根据演员档期、场地可用时间、天气情况、日夜需求等因素，
        智能生成最优拍摄计划。
      </p>
      <button
        onClick={onGenerate}
        disabled={isGenerating}
        className={`px-6 py-2.5 rounded-lg font-medium transition-all ${
          isGenerating
            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
            : 'bg-film-gold text-film-indigo hover:bg-film-gold-light'
        }`}
      >
        {isGenerating ? '⏳ 正在生成排程...' : '✨ 开始自动排程'}
      </button>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10 max-w-2xl mx-auto">
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <div className="text-2xl mb-2">🎭</div>
          <div className="text-sm font-medium text-white">演员档期</div>
          <div className="text-xs text-gray-500">自动匹配演员可用时间</div>
        </div>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <div className="text-2xl mb-2">🏙️</div>
          <div className="text-sm font-medium text-white">场地管理</div>
          <div className="text-xs text-gray-500">智能分组同场地拍摄</div>
        </div>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <div className="text-2xl mb-2">🌤️</div>
          <div className="text-sm font-medium text-white">天气参考</div>
          <div className="text-xs text-gray-500">外景优先安排晴天</div>
        </div>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <div className="text-2xl mb-2">🌙</div>
          <div className="text-sm font-medium text-white">日夜编排</div>
          <div className="text-xs text-gray-500">根据内容匹配时段</div>
        </div>
      </div>
    </div>
  )
}

interface ListViewProps {
  scheduleDays: ScheduleDay[]
  shootingDays: ScheduleDay[]
  selectedDate: string | null
  selectedDay: ScheduleDay | undefined
  onSelectDate: (date: string) => void
  actors: Actor[]
  locations: Location[]
  equipment: Equipment[]
  onDragStart: (shot: ScheduledShot, date: string, index: number) => void
  onDragEnd: () => void
  onDragOverDay: (e: React.DragEvent, date: string) => void
  onDropOnDay: (date: string, index: number) => void
  dragOverDate: string | null
  dragOverIndex: number | null
  setDragOverIndex: (index: number | null) => void
  draggedShot: { shot: ScheduledShot; fromDate: string; fromIndex: number } | null
  activeShotId: string | null
  onActiveShotChange: (id: string | null) => void
  onDownloadCallSheet: (day: ScheduleDay) => void
  crossCityInfo: ReturnType<typeof getCrossCityShootingInfo>
  conflicts: ResourceConflict[]
}

function ListView(props: ListViewProps) {
  const {
    shootingDays,
    selectedDate,
    selectedDay,
    onSelectDate,
    actors,
    locations,
    onDragStart,
    onDragEnd,
    onDragOverDay,
    onDropOnDay,
    dragOverDate,
    dragOverIndex,
    setDragOverIndex,
    draggedShot,
    activeShotId,
    onActiveShotChange,
    onDownloadCallSheet,
    crossCityInfo,
    conflicts,
  } = props

  const getConflictsForShot = (shotId: string) => {
    return conflicts.filter(
      (c) =>
        (c.shotA.shotId === shotId || c.shotB.shotId === shotId),
    )
  }

  const getDayConflictCount = (date: string) => {
    return conflicts.filter((c) => {
      const day = shootingDays.find((d) => d.date === date)
      if (!day) return false
      return day.shots.some((s) => s.shotId === c.shotA.shotId || s.shotId === c.shotB.shotId)
    }).length
  }

  return (
    <div className="flex gap-4">
      <div className="w-48 flex-shrink-0 space-y-2">
        <div className="text-xs text-gray-400 font-medium mb-2">拍摄日程</div>
        {shootingDays.map((day) => {
          const dayConflictCount = getDayConflictCount(day.date)
          return (
            <button
              key={day.date}
              onClick={() => onSelectDate(day.date)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                selectedDate === day.date
                  ? 'bg-film-gold/20 border-film-gold/30'
                  : 'bg-white/5 border-white/10 hover:bg-white/10'
              } ${dragOverDate === day.date ? 'ring-2 ring-film-gold' : ''} ${
                dayConflictCount > 0 ? 'border-red-500/40' : ''
              }`}
              onDragOver={(e) => onDragOverDay(e, day.date)}
              onDrop={() => {
                const dayShots = selectedDay?.shots || []
                onDropOnDay(day.date, dayShots.length)
              }}
              onDragLeave={() => setDragOverIndex(null)}
            >
              <div className="flex items-center gap-2">
                <span>{WEATHER_ICONS[day.weather]}</span>
                <span className={`text-sm font-medium ${selectedDate === day.date ? 'text-film-gold' : 'text-white'}`}>
                  {day.date.slice(5)}
                </span>
                {dayConflictCount > 0 && (
                  <span className="ml-auto w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
                    {dayConflictCount}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {day.dayOfWeek} · {day.shots.length}场
              </div>
              <div className="text-xs text-gray-500">
                📍 {day.city}
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex-1 min-w-0">
        {selectedDay ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>{WEATHER_ICONS[selectedDay.weather]}</span>
                  {selectedDay.date} {selectedDay.dayOfWeek}
                </h4>
                <div className="text-sm text-gray-400 flex items-center gap-3 mt-1">
                  <span>{WEATHER_LABELS[selectedDay.weather]}</span>
                  <span>📍 {selectedDay.city}</span>
                  <span>🎬 {selectedDay.shots.length} 场</span>
                  <span>⏱️ {selectedDay.totalHours} 小时</span>
                </div>
              </div>
              <button
                onClick={() => onDownloadCallSheet(selectedDay)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 text-gray-200 transition-all"
              >
                📄 导出通告单
              </button>
            </div>

            {crossCityInfo.transitions.length > 0 && (
              <div className="mb-4 bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
                <div className="text-sm font-medium text-purple-400 flex items-center gap-2 mb-2">
                  <span>✈️</span>
                  跨城市拍摄管理
                </div>
                <div className="text-xs text-gray-300 mb-2">
                  共涉及 {crossCityInfo.cities.length} 个城市: {crossCityInfo.cities.join(' → ')}
                </div>
                <div className="space-y-2">
                  {crossCityInfo.transitions.map((t, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-black/20 rounded p-2 text-xs">
                      <span className="text-gray-400">{t.fromDate.slice(5)}</span>
                      <span className="text-blue-400">{t.fromCity}</span>
                      <span className="text-gray-500">✈️</span>
                      <span className="text-blue-400">{t.toCity}</span>
                      <span className="text-gray-500 ml-auto">转场日</span>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-gray-500 mt-2 pt-2 border-t border-white/10">
                  💡 建议：跨城市转场日安排在非拍摄日，预留交通和设备搬运时间
                </div>
              </div>
            )}

            <div className="space-y-2">
              {selectedDay.shots.map((shot, idx) => {
                const loc = locations.find((l) => l.id === shot.locationId)
                const isActive = activeShotId === shot.shotId
                const isDragOver = dragOverDate === selectedDay.date && dragOverIndex === idx
                const shotConflicts = getConflictsForShot(shot.shotId)
                const hasConflict = shotConflicts.length > 0
                const hasErrorConflict = shotConflicts.some((c) => c.severity === 'error')
                const hasWarningConflict = shotConflicts.some((c) => c.severity === 'warning')

                return (
                  <div key={shot.shotId}>
                    {isDragOver && draggedShot && draggedShot.fromIndex !== idx && (
                      <div className="h-12 border-2 border-dashed border-film-gold/50 rounded-lg mb-2 flex items-center justify-center text-film-gold/50 text-xs">
                        放置到这里
                      </div>
                    )}
                    <div
                      draggable
                      onDragStart={() => onDragStart(shot, selectedDay!.date, idx)}
                      onDragEnd={onDragEnd}
                      onClick={() => onActiveShotChange(shot.shotId)}
                      className={`bg-white/5 rounded-lg border p-3 cursor-move transition-all relative ${
                        isActive ? 'border-film-gold bg-film-gold/10' : 'border-white/10 hover:border-white/20'
                      } ${draggedShot?.shot.shotId === shot.shotId ? 'opacity-50' : ''} ${
                        hasErrorConflict
                          ? 'border-red-500/50 ring-1 ring-red-500/30'
                          : hasWarningConflict
                          ? 'border-yellow-500/50 ring-1 ring-yellow-500/30'
                          : ''
                      }`}
                    >
                      {hasConflict && (
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          {hasErrorConflict && (
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" title="严重冲突" />
                          )}
                          {hasWarningConflict && !hasErrorConflict && (
                            <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" title="警告冲突" />
                          )}
                        </div>
                      )}
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-film-gold/20 text-film-gold flex items-center justify-center text-sm font-bold flex-shrink-0">
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-white">
                              {shot.startTime} - {shot.endTime}
                            </span>
                            <span className="text-xs text-gray-500">
                              #{shot.shotIndex + 1}
                            </span>
                          </div>
                          <p className="text-sm text-gray-300 line-clamp-2">{shot.content}</p>
                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              📍 {loc?.name || shot.locationId}
                            </span>
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              ⏱️ {shot.duration}分钟
                            </span>
                          </div>
                          <div className="flex items-center gap-1 mt-2 flex-wrap">
                            {shot.actors.map((actorId) => {
                              const actor = actors.find((a) => a.id === actorId)
                              return (
                                <span
                                  key={actorId}
                                  className="text-xs px-2 py-0.5 rounded-full"
                                  style={{
                                    backgroundColor: (actor?.color || '#666') + '30',
                                    color: actor?.color || '#666',
                                  }}
                                >
                                  {actor?.name || actorId}
                                </span>
                              )
                            })}
                          </div>
                          {hasConflict && (
                            <div className="mt-3 pt-3 border-t border-white/10 space-y-1">
                              {shotConflicts.map((c, cIdx) => (
                                <div
                                  key={cIdx}
                                  className={`text-xs flex items-center gap-2 p-2 rounded ${
                                    c.severity === 'error' ? 'bg-red-500/10 text-red-300' : 'bg-yellow-500/10 text-yellow-300'
                                  }`}
                                >
                                  <span>{c.severity === 'error' ? '⛔' : '⚠️'}</span>
                                  <span className="flex-1">{c.description}</span>
                                  <span className="text-gray-500 shrink-0">
                                    与 #{c.shotB.shotIndex + 1} ({c.shotB.time})
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="text-gray-500 text-lg cursor-grab active:cursor-grabbing">
                          ⋮⋮
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
              {dragOverDate === selectedDay.date && dragOverIndex === selectedDay.shots.length && (
                <div className="h-12 border-2 border-dashed border-film-gold/50 rounded-lg flex items-center justify-center text-film-gold/50 text-xs">
                  放置到这里
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            选择左侧日期查看详细拍摄计划
          </div>
        )}
      </div>
    </div>
  )
}

interface CalendarViewProps {
  scheduleDays: ScheduleDay[]
  selectedDate: string | null
  onSelectDate: (date: string) => void
  locations: Location[]
  constraints: ScheduleConstraint
  conflicts: ResourceConflict[]
}

function CalendarView({ scheduleDays, selectedDate, onSelectDate, locations, constraints, conflicts }: CalendarViewProps) {
  const startDate = constraints.startDate
  const endDate = constraints.endDate

  const start = new Date(startDate)
  const end = new Date(endDate)
  const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1

  const weeks: ScheduleDay[][] = []
  let currentWeek: (ScheduleDay | null)[] = []

  const firstDayOfWeek = new Date(startDate).getDay()
  for (let i = 0; i < firstDayOfWeek; i++) {
    currentWeek.push(null)
  }

  const getDayConflictCount = (day: ScheduleDay) => {
    if (!day.shots || day.shots.length === 0) return 0
    return conflicts.filter((c) =>
      day.shots.some((s) => s.shotId === c.shotA.shotId || s.shotId === c.shotB.shotId),
    ).length
  }

  const getCityChangeInfo = (day: ScheduleDay, prevDay: ScheduleDay | null | undefined) => {
    if (!prevDay || prevDay.city === '-' || day.city === '-') return null
    if (prevDay.city !== day.city) {
      return { from: prevDay.city, to: day.city }
    }
    return null
  }

  for (let i = 0; i < totalDays; i++) {
    const date = new Date(startDate)
    date.setDate(date.getDate() + i)
    const dateStr = date.toISOString().split('T')[0]
    const day = scheduleDays.find((d) => d.date === dateStr)

    if (day) {
      currentWeek.push(day)
    } else {
      const emptyDay: ScheduleDay = {
        date: dateStr,
        dayOfWeek: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()],
        weather: 'sunny',
        sunrise: '05:30',
        sunset: '19:30',
        shots: [],
        totalHours: 0,
        city: '-',
      }
      currentWeek.push(emptyDay)
    }

    if (currentWeek.length === 7) {
      weeks.push(currentWeek as ScheduleDay[])
      currentWeek = []
    }
  }

  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push(null)
    }
    weeks.push(currentWeek as ScheduleDay[])
  }

  const allDaysFlat: (ScheduleDay | null)[] = []
  for (const w of weeks) {
    for (const d of w) allDaysFlat.push(d)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="grid grid-cols-7 gap-2 flex-1">
          {['日', '一', '二', '三', '四', '五', '六'].map((day, idx) => (
            <div
              key={day}
              className={`text-center text-xs font-medium py-2 ${
                idx === 0 || idx === 6 ? 'text-red-400' : 'text-gray-400'
              }`}
            >
              周{day}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-4 flex items-center gap-4 text-xs flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-gray-400">严重冲突</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-yellow-500" />
          <span className="text-gray-400">资源警告</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-purple-500" />
          <span className="text-gray-400">跨城市转场</span>
        </div>
      </div>

      <div className="space-y-2">
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="grid grid-cols-7 gap-2">
            {week.map((day, dayIdx) => {
              if (!day) {
                return <div key={dayIdx} className="h-32" />
              }

              const isSelected = selectedDate === day.date
              const hasShots = day.shots.length > 0
              const dayConflictCount = getDayConflictCount(day)
              const hasErrorConflict = conflicts.some(
                (c) =>
                  c.severity === 'error' &&
                  day.shots.some((s) => s.shotId === c.shotA.shotId || s.shotId === c.shotB.shotId),
              )

              const dayIndex = weekIdx * 7 + dayIdx
              const prevDay = dayIndex > 0 ? allDaysFlat[dayIndex - 1] : null
              const cityChange = prevDay && prevDay.shots && prevDay.shots.length > 0 ? getCityChangeInfo(day, prevDay) : null

              return (
                <button
                  key={day.date}
                  onClick={() => hasShots && onSelectDate(day.date)}
                  className={`h-32 p-2 rounded-lg border text-left transition-all relative ${
                    isSelected
                      ? 'bg-film-gold/20 border-film-gold/50'
                      : hasShots
                      ? 'bg-white/5 border-white/10 hover:bg-white/10 cursor-pointer'
                      : 'bg-white/5 border-white/5 opacity-50'
                  } ${hasErrorConflict ? 'border-red-500/50' : ''} ${
                    dayConflictCount > 0 && !hasErrorConflict ? 'border-yellow-500/40' : ''
                  }`}
                >
                  {cityChange && (
                    <div
                      className="absolute -top-1 left-1/2 -translate-x-1/2 text-xs px-1.5 py-0.5 rounded bg-purple-500 text-white whitespace-nowrap z-10"
                      title={`${cityChange.from} → ${cityChange.to}`}
                    >
                      ✈️ {cityChange.from.slice(0, 1)}→{cityChange.to.slice(0, 1)}
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-medium ${isSelected ? 'text-film-gold' : 'text-white'}`}>
                      {day.date.slice(5)}
                    </span>
                    <div className="flex items-center gap-1">
                      {dayConflictCount > 0 && (
                        <span
                          className={`w-4 h-4 rounded-full text-white text-xs flex items-center justify-center font-bold ${
                            hasErrorConflict ? 'bg-red-500' : 'bg-yellow-500'
                          }`}
                        >
                          {dayConflictCount}
                        </span>
                      )}
                      {hasShots && <span className="text-sm">{WEATHER_ICONS[day.weather]}</span>}
                    </div>
                  </div>

                  {hasShots ? (
                    <div className="space-y-1 overflow-hidden">
                      <div className="text-xs text-gray-400 flex items-center gap-1">
                        <span>{day.shots.length}场</span>
                        <span>·</span>
                        <span>{day.totalHours}h</span>
                        {day.city !== '-' && (
                          <>
                            <span>·</span>
                            <span className="text-blue-400">📍{day.city.slice(0, 2)}</span>
                          </>
                        )}
                      </div>
                      {day.shots.slice(0, 2).map((shot) => {
                        const loc = locations.find((l) => l.id === shot.locationId)
                        const hasShotConflict = conflicts.some(
                          (c) => c.shotA.shotId === shot.shotId || c.shotB.shotId === shot.shotId,
                        )
                        return (
                          <div
                            key={shot.shotId}
                            className={`text-xs rounded px-1.5 py-0.5 truncate ${
                              hasShotConflict
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-white/10 text-gray-300'
                            }`}
                          >
                            {shot.startTime} {loc?.name?.slice(0, 4)}
                          </div>
                        )
                      })}
                      {day.shots.length > 2 && (
                        <div className="text-xs text-gray-500">+{day.shots.length - 2} 更多</div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-gray-600 mt-4">无拍摄</div>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

interface ResourceViewProps {
  scheduleDays: ScheduleDay[]
  actors: Actor[]
  locations: Location[]
  equipment: Equipment[]
}

function ResourceView({ scheduleDays, actors, locations, equipment }: ResourceViewProps) {
  const [activeTab, setActiveTab] = useState<'actors' | 'locations' | 'equipment'>('actors')

  const maxHours = 12

  const renderResourceBar = (hours: number) => {
    const percentage = Math.min((hours / maxHours) * 100, 100)
    let color = 'bg-green-500'
    if (hours > 8) color = 'bg-yellow-500'
    if (hours > 10) color = 'bg-red-500'

    return (
      <div className="w-full bg-white/10 rounded-full h-2">
        <div
          className={`h-full rounded-full ${color} transition-all`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        {([
          { k: 'actors', label: '🎭 演员' },
          { k: 'locations', label: '🏙️ 场地' },
          { k: 'equipment', label: '🎥 设备' },
        ] as const).map((tab) => (
          <button
            key={tab.k}
            onClick={() => setActiveTab(tab.k)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.k
                ? 'bg-film-gold/20 text-film-gold border border-film-gold/30'
                : 'bg-white/5 text-gray-400 hover:text-white border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'actors' && (
        <div className="space-y-3">
          {actors.map((actor) => {
            const util = getResourceUtilization(scheduleDays, 'actor', actor.id)
            const totalHours = util.reduce((sum, u) => sum + u.hours, 0)
            const totalShots = util.reduce((sum, u) => sum + u.shotCount, 0)

            return (
              <div key={actor.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: actor.color }}
                    >
                      {actor.name[0]}
                    </div>
                    <div>
                      <div className="font-medium text-white">{actor.name}</div>
                      <div className="text-xs text-gray-500">{actor.role}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-white">{totalHours.toFixed(1)} 小时</div>
                    <div className="text-xs text-gray-500">{totalShots} 场</div>
                  </div>
                </div>

                <div className="flex gap-1">
                  {util.map((u) => (
                    <div key={u.date} className="flex-1 flex flex-col items-center">
                      {renderResourceBar(u.hours)}
                      <span className="text-xs text-gray-600 mt-1">{u.date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {activeTab === 'locations' && (
        <div className="space-y-3">
          {locations.map((loc) => {
            const util = getResourceUtilization(scheduleDays, 'location', loc.id)
            const totalHours = util.reduce((sum, u) => sum + u.hours, 0)
            const totalShots = util.reduce((sum, u) => sum + u.shotCount, 0)

            return (
              <div key={loc.id} className="bg-white/5 rounded-lg p-4 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="font-medium text-white">{loc.name}</div>
                    <div className="text-xs text-gray-500">📍 {loc.city} · {loc.address}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-white">{totalHours.toFixed(1)} 小时</div>
                    <div className="text-xs text-gray-500">{totalShots} 场</div>
                  </div>
                </div>

                <div className="flex gap-1">
                  {util.map((u) => (
                    <div key={u.date} className="flex-1 flex flex-col items-center">
                      {renderResourceBar(u.hours)}
                      <span className="text-xs text-gray-600 mt-1">{u.date.slice(5)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-white/10">
                  <span className={`text-xs ${loc.indoor ? 'text-green-400' : 'text-blue-400'}`}>
                    {loc.indoor ? '🏠 室内' : '🌳 室外'}
                  </span>
                  <span className="text-xs text-gray-500">💰 ¥{loc.dailyCost}/天</span>
                  <span className="text-xs text-gray-500">👥 容纳{loc.capacity}人</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {activeTab === 'equipment' && (
        <div className="grid grid-cols-2 gap-3">
          {equipment.map((eq) => {
            const util = getResourceUtilization(scheduleDays, 'equipment', eq.id)
            const totalHours = util.reduce((sum, u) => sum + u.hours, 0)
            const totalShots = util.reduce((sum, u) => sum + u.shotCount, 0)

            const categoryIcons: Record<string, string> = {
              camera: '📷',
              lighting: '💡',
              sound: '🎤',
              grip: '🔧',
              other: '📦',
            }

            return (
              <div key={eq.id} className="bg-white/5 rounded-lg p-3 border border-white/10">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">{categoryIcons[eq.category] || '📦'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">{eq.name}</div>
                    <div className="text-xs text-gray-500">x{eq.quantity} · ¥{eq.dailyCost}/天</div>
                  </div>
                </div>
                <div className="text-xs text-gray-400">
                  使用 {totalShots} 场 · {totalHours.toFixed(1)} 小时
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface TeamViewProps {
  teamMembers: TeamMember[]
  onExportRoster: () => void
  actors: Actor[]
}

function TeamView({ teamMembers, onExportRoster, actors }: TeamViewProps) {
  const departments = ['direction', 'cinematography', 'sound', 'art', 'production', 'acting']

  const departmentLabels: Record<string, string> = {
    direction: '导演组',
    cinematography: '摄影组',
    sound: '录音组',
    art: '美术组',
    production: '制片组',
    acting: '演员组',
  }

  const departmentColors: Record<string, string> = {
    direction: 'from-yellow-500 to-orange-500',
    cinematography: 'from-blue-500 to-cyan-500',
    sound: 'from-green-500 to-emerald-500',
    art: 'from-purple-500 to-pink-500',
    production: 'from-red-500 to-rose-500',
    acting: 'from-indigo-500 to-violet-500',
  }

  const allTeamMembers = [
    ...teamMembers,
    ...actors.map((actor) => ({
      id: actor.id,
      name: actor.name,
      role: actor.role,
      department: 'acting' as const,
      phone: '13800000000',
      email: `${actor.name}@film.com`,
      callTime: '06:30',
      wrapTime: '19:00',
      assignedShots: [] as string[],
    })),
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-lg font-bold text-white">团队协作</h4>
        <button
          onClick={onExportRoster}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10 text-gray-200 transition-all"
        >
          📤 导出名单
        </button>
      </div>

      <div className="space-y-6">
        {departments.map((dept) => {
          const members = allTeamMembers.filter((m) => m.department === dept)
          if (members.length === 0) return null

          return (
            <div key={dept}>
              <div className={`text-sm font-medium text-white mb-3 flex items-center gap-2`}>
                <div className={`w-1 h-5 rounded-full bg-gradient-to-b ${departmentColors[dept]}`} />
                {departmentLabels[dept]}
                <span className="text-xs text-gray-500">({members.length}人)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="bg-white/5 rounded-lg p-3 border border-white/10 hover:bg-white/10 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-full bg-gradient-to-br ${departmentColors[dept]} flex items-center justify-center text-white font-bold`}
                      >
                        {member.name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-white">{member.name}</div>
                        <div className="text-xs text-gray-500">{member.role}</div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-500">电话</span>
                        <div className="text-gray-300">{member.phone}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">邮箱</span>
                        <div className="text-gray-300 truncate">{member.email}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">出工</span>
                        <div className="text-green-400">{member.callTime}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">收工</span>
                        <div className="text-red-400">{member.wrapTime}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface ExportModalProps {
  onClose: () => void
  onExport: (options: ExportOption) => void
  onExportTeam: () => void
}

function ExportModal({ onClose, onExport, onExportTeam }: ExportModalProps) {
  const [options, setOptions] = useState<ExportOption>({
    format: 'csv',
    includeActors: true,
    includeEquipment: true,
    includeLocations: true,
    includeWeather: true,
    dailySummary: true,
  })

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-film-indigo rounded-xl border border-white/10 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h4 className="text-lg font-bold text-white">导出拍摄计划</h4>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-white mb-2 block">导出格式</label>
            <div className="flex gap-2">
              {(['csv', 'excel', 'pdf'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setOptions({ ...options, format: fmt })}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                    options.format === fmt
                      ? 'bg-film-gold/20 text-film-gold border border-film-gold/30'
                      : 'bg-white/5 text-gray-400 border border-white/10'
                  }`}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-white mb-2 block">导出内容</label>
            <div className="space-y-2">
              {([
                { k: 'includeActors', label: '包含演员信息' },
                { k: 'includeEquipment', label: '包含设备信息' },
                { k: 'includeLocations', label: '包含场地信息' },
                { k: 'includeWeather', label: '包含天气信息' },
                { k: 'dailySummary', label: '每日摘要' },
              ] as const).map((opt) => (
                <label
                  key={opt.k}
                  className="flex items-center gap-3 p-2 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-all"
                >
                  <input
                    type="checkbox"
                    checked={options[opt.k]}
                    onChange={(e) => setOptions({ ...options, [opt.k]: e.target.checked })}
                    className="w-4 h-4 accent-film-gold"
                  />
                  <span className="text-sm text-gray-300">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                onExport(options)
                onClose()
              }}
              className="w-full py-3 rounded-lg bg-film-gold text-film-indigo font-medium hover:bg-film-gold-light transition-all"
            >
              📥 下载拍摄计划表
            </button>
          </div>

          <div className="pt-2 border-t border-white/10">
            <button
              onClick={() => {
                onExportTeam()
                onClose()
              }}
              className="w-full py-2 rounded-lg bg-white/10 text-white font-medium hover:bg-white/15 transition-all text-sm"
            >
              👥 导出团队人员名单
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

interface SettingsModalProps {
  constraints: ScheduleConstraint
  onConstraintsChange: (c: ScheduleConstraint) => void
  actors: Actor[]
  onActorsChange: (a: Actor[]) => void
  locations: Location[]
  onLocationsChange: (l: Location[]) => void
  equipment: Equipment[]
  onEquipmentChange: (e: Equipment[]) => void
  onClose: () => void
}

function SettingsModal({
  constraints,
  onConstraintsChange,
  actors,
  onActorsChange,
  locations,
  onLocationsChange,
  equipment,
  onEquipmentChange,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'actors' | 'locations' | 'equipment'>('general')
  const [editingActor, setEditingActor] = useState<Actor | null>(null)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(null)
  const [actorAvailabilityInput, setActorAvailabilityInput] = useState('')

  const generateId = () => Math.random().toString(36).substring(2, 11)
  const getRandomColor = () => {
    const colors = ['#F59E0B', '#EC4899', '#10B981', '#8B5CF6', '#EF4444', '#3B82F6', '#14B8A6', '#F97316']
    return colors[Math.floor(Math.random() * colors.length)]
  }

  const handleAddActor = () => {
    setEditingActor({
      id: 'actor-' + generateId(),
      name: '',
      role: '',
      color: getRandomColor(),
      dailyRate: 10000,
      availability: [],
      skills: [],
    })
    setActorAvailabilityInput('')
  }

  const handleSaveActor = () => {
    if (!editingActor || !editingActor.name.trim()) return
    const availabilityDates = actorAvailabilityInput
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
    const updatedActor = { ...editingActor, availability: availabilityDates }

    if (actors.find((a) => a.id === editingActor.id)) {
      onActorsChange(actors.map((a) => (a.id === editingActor.id ? updatedActor : a)))
    } else {
      onActorsChange([...actors, updatedActor])
    }
    setEditingActor(null)
    setActorAvailabilityInput('')
  }

  const handleDeleteActor = (id: string) => {
    if (window.confirm('确定要删除这个演员吗？')) {
      onActorsChange(actors.filter((a) => a.id !== id))
    }
  }

  const handleEditActor = (actor: Actor) => {
    setEditingActor({ ...actor })
    setActorAvailabilityInput(actor.availability.join(', '))
  }

  const handleAddLocation = () => {
    setEditingLocation({
      id: 'loc-' + generateId(),
      name: '',
      city: '北京',
      address: '',
      dailyCost: 5000,
      capacity: 20,
      availableTimes: ['08:00-20:00'],
      indoor: true,
      hasPower: true,
      hasRestroom: true,
    })
  }

  const handleSaveLocation = () => {
    if (!editingLocation || !editingLocation.name.trim()) return
    if (locations.find((l) => l.id === editingLocation.id)) {
      onLocationsChange(locations.map((l) => (l.id === editingLocation.id ? editingLocation : l)))
    } else {
      onLocationsChange([...locations, editingLocation])
    }
    setEditingLocation(null)
  }

  const handleDeleteLocation = (id: string) => {
    if (window.confirm('确定要删除这个场地吗？')) {
      onLocationsChange(locations.filter((l) => l.id !== id))
    }
  }

  const handleAddEquipment = () => {
    setEditingEquipment({
      id: 'eq-' + generateId(),
      name: '',
      category: 'other',
      dailyCost: 100,
      quantity: 1,
      available: true,
    })
  }

  const handleSaveEquipment = () => {
    if (!editingEquipment || !editingEquipment.name.trim()) return
    if (equipment.find((e) => e.id === editingEquipment.id)) {
      onEquipmentChange(equipment.map((e) => (e.id === editingEquipment.id ? editingEquipment : e)))
    } else {
      onEquipmentChange([...equipment, editingEquipment])
    }
    setEditingEquipment(null)
  }

  const handleDeleteEquipment = (id: string) => {
    if (window.confirm('确定要删除这个设备吗？')) {
      onEquipmentChange(equipment.filter((e) => e.id !== id))
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-film-indigo rounded-xl border border-white/10 w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h4 className="text-lg font-bold text-white">排程设置</h4>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl"
          >
            ×
          </button>
        </div>

        <div className="flex border-b border-white/10">
          {([
            { k: 'general', label: '⚙️ 通用' },
            { k: 'actors', label: `🎭 演员(${actors.length})` },
            { k: 'locations', label: `🏙️ 场地(${locations.length})` },
            { k: 'equipment', label: `🎥 设备(${equipment.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.k}
              onClick={() => {
                setActiveTab(tab.k)
                setEditingActor(null)
                setEditingLocation(null)
                setEditingEquipment(null)
              }}
              className={`flex-1 py-2.5 text-sm font-medium transition-all border-b-2 ${
                activeTab === tab.k
                  ? 'text-film-gold border-film-gold'
                  : 'text-gray-400 border-transparent hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">开始日期</label>
                  <input
                    type="date"
                    value={constraints.startDate}
                    onChange={(e) => onConstraintsChange({ ...constraints, startDate: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">结束日期</label>
                  <input
                    type="date"
                    value={constraints.endDate}
                    onChange={(e) => onConstraintsChange({ ...constraints, endDate: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">上班时间</label>
                  <input
                    type="time"
                    value={constraints.workStartTime}
                    onChange={(e) => onConstraintsChange({ ...constraints, workStartTime: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">下班时间</label>
                  <input
                    type="time"
                    value={constraints.workEndTime}
                    onChange={(e) => onConstraintsChange({ ...constraints, workEndTime: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">午休开始</label>
                  <input
                    type="time"
                    value={constraints.lunchBreak.start}
                    onChange={(e) => onConstraintsChange({
                      ...constraints,
                      lunchBreak: { ...constraints.lunchBreak, start: e.target.value },
                    })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">午休时长(分钟)</label>
                  <input
                    type="number"
                    value={constraints.lunchBreak.duration}
                    onChange={(e) => onConstraintsChange({
                      ...constraints,
                      lunchBreak: { ...constraints.lunchBreak, duration: parseInt(e.target.value) || 60 },
                    })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">每天最大场数</label>
                  <input
                    type="number"
                    value={constraints.maxShotsPerDay}
                    onChange={(e) => onConstraintsChange({ ...constraints, maxShotsPerDay: parseInt(e.target.value) || 8 })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">最小布场时间(分钟)</label>
                  <input
                    type="number"
                    value={constraints.minSetupTime}
                    onChange={(e) => onConstraintsChange({ ...constraints, minSetupTime: parseInt(e.target.value) || 30 })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-1 block">跨城市转场时间(分钟)</label>
                <input
                  type="number"
                  value={constraints.travelTimeBetweenCities}
                  onChange={(e) => onConstraintsChange({ ...constraints, travelTimeBetweenCities: parseInt(e.target.value) || 120 })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                />
                <p className="text-xs text-gray-500 mt-1">不同城市之间场地转换需要的额外时间</p>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-all">
                  <input
                    type="checkbox"
                    checked={constraints.preferSameLocationGrouping}
                    onChange={(e) => onConstraintsChange({ ...constraints, preferSameLocationGrouping: e.target.checked })}
                    className="w-4 h-4 accent-film-gold"
                  />
                  <div>
                    <span className="text-sm text-white">同场地优先分组拍摄</span>
                    <div className="text-xs text-gray-500">减少转场时间，提高效率</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-all">
                  <input
                    type="checkbox"
                    checked={constraints.considerWeather}
                    onChange={(e) => onConstraintsChange({ ...constraints, considerWeather: e.target.checked })}
                    className="w-4 h-4 accent-film-gold"
                  />
                  <div>
                    <span className="text-sm text-white">考虑天气因素</span>
                    <div className="text-xs text-gray-500">外景优先安排在晴天拍摄</div>
                  </div>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'actors' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm text-gray-400">管理演员信息、档期和技能</p>
                <button
                  onClick={handleAddActor}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-film-gold/20 text-film-gold border border-film-gold/30 hover:bg-film-gold/30 transition-all flex items-center gap-1"
                >
                  <span>+</span> 添加演员
                </button>
              </div>

              {editingActor && (
                <div className="bg-white/5 rounded-xl p-4 border border-film-gold/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-bold text-film-gold">
                      {actors.find((a) => a.id === editingActor.id) ? '编辑演员' : '新增演员'}
                    </h5>
                    <button onClick={() => setEditingActor(null)} className="text-gray-400 hover:text-white text-lg">×</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">姓名 *</label>
                      <input
                        type="text"
                        value={editingActor.name}
                        onChange={(e) => setEditingActor({ ...editingActor, name: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="张三"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">角色</label>
                      <input
                        type="text"
                        value={editingActor.role}
                        onChange={(e) => setEditingActor({ ...editingActor, role: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="男主角"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">日薪(元)</label>
                      <input
                        type="number"
                        value={editingActor.dailyRate}
                        onChange={(e) => setEditingActor({ ...editingActor, dailyRate: parseInt(e.target.value) || 0 })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">标识颜色</label>
                      <input
                        type="color"
                        value={editingActor.color}
                        onChange={(e) => setEditingActor({ ...editingActor, color: e.target.value })}
                        className="w-full h-10 bg-white/5 border border-white/10 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">可用档期 (多个日期用逗号或空格分隔，格式 YYYY-MM-DD)</label>
                    <textarea
                      value={actorAvailabilityInput}
                      onChange={(e) => setActorAvailabilityInput(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50 resize-none"
                      rows={2}
                      placeholder="2026-06-15, 2026-06-16, 2026-06-17"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">技能 (多个用逗号分隔)</label>
                    <input
                      type="text"
                      value={editingActor.skills.join(', ')}
                      onChange={(e) => setEditingActor({
                        ...editingActor,
                        skills: e.target.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
                      })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      placeholder="动作戏, 哭戏, 骑马"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingActor(null)}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/15 border border-white/10 transition-all"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSaveActor}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-film-gold text-film-indigo hover:bg-film-gold-light transition-all"
                    >
                      保存
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {actors.map((actor) => (
                  <div
                    key={actor.id}
                    className="bg-white/5 rounded-lg p-3 border border-white/10 hover:bg-white/10 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                          style={{ backgroundColor: actor.color }}
                        >
                          {actor.name[0] || '?'}
                        </div>
                        <div>
                          <div className="font-medium text-white">{actor.name}</div>
                          <div className="text-xs text-gray-500">{actor.role || '未指定角色'} · ¥{actor.dailyRate}/天</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEditActor(actor)}
                          className="p-1.5 rounded text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                          title="编辑"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteActor(actor.id)}
                          className="p-1.5 rounded text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          title="删除"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-500">档期: </span>
                        <span className="text-gray-300">{actor.availability.length} 天可用</span>
                      </div>
                      <div>
                        <span className="text-gray-500">技能: </span>
                        <span className="text-gray-300">{actor.skills.length > 0 ? actor.skills.join('、') : '未设置'}</span>
                      </div>
                    </div>
                    {actor.availability.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {actor.availability.slice(0, 5).map((d) => (
                          <span key={d} className="text-xs px-2 py-0.5 rounded bg-green-500/20 text-green-400">
                            {d.slice(5)}
                          </span>
                        ))}
                        {actor.availability.length > 5 && (
                          <span className="text-xs text-gray-500">+{actor.availability.length - 5}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {actors.length === 0 && !editingActor && (
                  <div className="text-center py-8 text-gray-500">
                    <div className="text-3xl mb-2">🎭</div>
                    <p>暂无演员，点击上方"添加演员"开始创建</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'locations' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm text-gray-400">管理拍摄场地、城市和设施</p>
                <button
                  onClick={handleAddLocation}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-film-gold/20 text-film-gold border border-film-gold/30 hover:bg-film-gold/30 transition-all flex items-center gap-1"
                >
                  <span>+</span> 添加场地
                </button>
              </div>

              {editingLocation && (
                <div className="bg-white/5 rounded-xl p-4 border border-film-gold/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-bold text-film-gold">
                      {locations.find((l) => l.id === editingLocation.id) ? '编辑场地' : '新增场地'}
                    </h5>
                    <button onClick={() => setEditingLocation(null)} className="text-gray-400 hover:text-white text-lg">×</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="text-xs text-gray-400 mb-1 block">场地名称 *</label>
                      <input
                        type="text"
                        value={editingLocation.name}
                        onChange={(e) => setEditingLocation({ ...editingLocation, name: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="现代公寓内景"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">所在城市</label>
                      <input
                        type="text"
                        value={editingLocation.city}
                        onChange={(e) => setEditingLocation({ ...editingLocation, city: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="北京"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">日租金(元)</label>
                      <input
                        type="number"
                        value={editingLocation.dailyCost}
                        onChange={(e) => setEditingLocation({ ...editingLocation, dailyCost: parseInt(e.target.value) || 0 })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-xs text-gray-400 mb-1 block">详细地址</label>
                      <input
                        type="text"
                        value={editingLocation.address}
                        onChange={(e) => setEditingLocation({ ...editingLocation, address: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="朝阳区xxx街道"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">容纳人数</label>
                      <input
                        type="number"
                        value={editingLocation.capacity}
                        onChange={(e) => setEditingLocation({ ...editingLocation, capacity: parseInt(e.target.value) || 20 })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">可用时间段</label>
                      <input
                        type="text"
                        value={editingLocation.availableTimes.join(', ')}
                        onChange={(e) => setEditingLocation({
                          ...editingLocation,
                          availableTimes: e.target.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
                        })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="08:00-20:00"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-2 p-2 bg-white/5 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingLocation.indoor}
                        onChange={(e) => setEditingLocation({ ...editingLocation, indoor: e.target.checked })}
                        className="accent-film-gold"
                      />
                      <span className="text-xs text-gray-300">🏠 室内</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 bg-white/5 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingLocation.hasPower}
                        onChange={(e) => setEditingLocation({ ...editingLocation, hasPower: e.target.checked })}
                        className="accent-film-gold"
                      />
                      <span className="text-xs text-gray-300">⚡ 有电源</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 bg-white/5 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingLocation.hasRestroom}
                        onChange={(e) => setEditingLocation({ ...editingLocation, hasRestroom: e.target.checked })}
                        className="accent-film-gold"
                      />
                      <span className="text-xs text-gray-300">🚻 有卫生间</span>
                    </label>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingLocation(null)}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/15 border border-white/10 transition-all"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSaveLocation}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-film-gold text-film-indigo hover:bg-film-gold-light transition-all"
                    >
                      保存
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="bg-white/5 rounded-lg p-3 border border-white/10 hover:bg-white/10 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white">{loc.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">
                            📍 {loc.city}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">{loc.address || '无详细地址'}</div>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        <button
                          onClick={() => setEditingLocation({ ...loc })}
                          className="p-1.5 rounded text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                          title="编辑"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteLocation(loc.id)}
                          className="p-1.5 rounded text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          title="删除"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="text-gray-500">💰 ¥{loc.dailyCost}/天</span>
                      <span className="text-gray-500">👥 {loc.capacity}人</span>
                      <span className={`px-2 py-0.5 rounded ${loc.indoor ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                        {loc.indoor ? '🏠 室内' : '🌳 室外'}
                      </span>
                      {loc.hasPower && <span className="px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-400">⚡ 有电</span>}
                      {loc.hasRestroom && <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-400">🚻 卫生间</span>}
                      {loc.availableTimes.length > 0 && (
                        <span className="text-gray-500">⏰ {loc.availableTimes.join(', ')}</span>
                      )}
                    </div>
                  </div>
                ))}
                {locations.length === 0 && !editingLocation && (
                  <div className="text-center py-8 text-gray-500">
                    <div className="text-3xl mb-2">🏙️</div>
                    <p>暂无场地，点击上方"添加场地"开始创建</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'equipment' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm text-gray-400">管理拍摄设备和租赁信息</p>
                <button
                  onClick={handleAddEquipment}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-film-gold/20 text-film-gold border border-film-gold/30 hover:bg-film-gold/30 transition-all flex items-center gap-1"
                >
                  <span>+</span> 添加设备
                </button>
              </div>

              {editingEquipment && (
                <div className="bg-white/5 rounded-xl p-4 border border-film-gold/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-bold text-film-gold">
                      {equipment.find((e) => e.id === editingEquipment.id) ? '编辑设备' : '新增设备'}
                    </h5>
                    <button onClick={() => setEditingEquipment(null)} className="text-gray-400 hover:text-white text-lg">×</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="text-xs text-gray-400 mb-1 block">设备名称 *</label>
                      <input
                        type="text"
                        value={editingEquipment.name}
                        onChange={(e) => setEditingEquipment({ ...editingEquipment, name: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                        placeholder="ARRI Alexa Mini"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">设备类型</label>
                      <select
                        value={editingEquipment.category}
                        onChange={(e) => setEditingEquipment({
                          ...editingEquipment,
                          category: e.target.value as Equipment['category'],
                        })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      >
                        <option value="camera">📷 摄影机</option>
                        <option value="lighting">💡 灯光</option>
                        <option value="sound">🎤 录音</option>
                        <option value="grip">🔧 机械</option>
                        <option value="other">📦 其他</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">数量</label>
                      <input
                        type="number"
                        min={1}
                        value={editingEquipment.quantity}
                        onChange={(e) => setEditingEquipment({ ...editingEquipment, quantity: parseInt(e.target.value) || 1 })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">日租金(元)</label>
                      <input
                        type="number"
                        min={0}
                        value={editingEquipment.dailyCost}
                        onChange={(e) => setEditingEquipment({ ...editingEquipment, dailyCost: parseInt(e.target.value) || 0 })}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-film-gold/50"
                      />
                    </div>
                    <div className="flex items-center">
                      <label className="flex items-center gap-2 p-2 bg-white/5 rounded cursor-pointer w-full">
                        <input
                          type="checkbox"
                          checked={editingEquipment.available}
                          onChange={(e) => setEditingEquipment({ ...editingEquipment, available: e.target.checked })}
                          className="accent-film-gold"
                        />
                        <span className="text-xs text-gray-300">可用状态</span>
                      </label>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingEquipment(null)}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/15 border border-white/10 transition-all"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSaveEquipment}
                      className="px-4 py-2 rounded-lg text-xs font-medium bg-film-gold text-film-indigo hover:bg-film-gold-light transition-all"
                    >
                      保存
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[50vh] overflow-y-auto">
                {equipment.map((eq) => {
                  const categoryIcons: Record<string, string> = {
                    camera: '📷',
                    lighting: '💡',
                    sound: '🎤',
                    grip: '🔧',
                    other: '📦',
                  }
                  return (
                    <div
                      key={eq.id}
                      className="bg-white/5 rounded-lg p-3 border border-white/10 hover:bg-white/10 transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-xl">{categoryIcons[eq.category]}</span>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-white truncate">{eq.name}</div>
                            <div className="text-xs text-gray-500">x{eq.quantity} · ¥{eq.dailyCost}/天</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                          <button
                            onClick={() => setEditingEquipment({ ...eq })}
                            className="p-1.5 rounded text-xs text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                            title="编辑"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeleteEquipment(eq.id)}
                            className="p-1.5 rounded text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                            title="删除"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded ${eq.available ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {eq.available ? '✅ 可用' : '❌ 不可用'}
                        </span>
                      </div>
                    </div>
                  )
                })}
                {equipment.length === 0 && !editingEquipment && (
                  <div className="col-span-2 text-center py-8 text-gray-500">
                    <div className="text-3xl mb-2">🎥</div>
                    <p>暂无设备，点击上方"添加设备"开始创建</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-film-gold text-film-indigo hover:bg-film-gold-light transition-all"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  )
}
