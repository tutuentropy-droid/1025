import { useState, useCallback, useRef, useEffect } from 'react'
import type { Shot, Storyboard, DirectorStyleType, MultiTrackState, NonlinearNarrativeState, ActorStateSystemState } from '@/types'
import {
  generateStoryboard,
  regenerateShot,
  applyStyleToStoryboard,
  deleteShot as deleteShotService,
} from '@/services/storyboardGenerator'
import { generateMultiTrackFromShots } from '@/services/multiTrackGenerator'
import { createInitialNarrativeState } from '@/services/nonlinearNarrative'
import { buildActorStateFromShots } from '@/services/characterState'
import { Header } from '@/components/Header'
import { TextInputArea } from '@/components/TextInputArea'
import { DirectorStyleSelector } from '@/components/DirectorStyleSelector'
import { ShotGrid } from '@/components/ShotGrid'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ActionBar } from '@/components/ActionBar'
import { StoryTimeline } from '@/components/StoryTimeline'
import { EmotionChart } from '@/components/EmotionChart'
import { MultiTrackEditor } from '@/components/MultiTrackEditor'
import { NonlinearNarrativeEditor } from '@/components/NonlinearNarrativeEditor'
import { ActorStateSystem } from '@/components/ActorStateSystem'
import { DirectorModePanel } from '@/components/DirectorModePanel'
import { RiskWarningPanel } from '@/components/RiskWarningPanel'
import { SnapshotManager } from '@/components/SnapshotManager'
import { BudgetSystem } from '@/components/BudgetSystem'
import { BudgetComparisonView } from '@/components/BudgetComparisonView'
import { useHistory } from '@/hooks/useHistory'
import { useDirectorMode } from '@/hooks/useDirectorMode'

export function App() {
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(false)
  const [expandedShotId, setExpandedShotId] = useState<string | null>(null)
  const [activeShotId, setActiveShotId] = useState<string | null>(null)
  const [directorStyle, setDirectorStyle] = useState<DirectorStyleType>('none')
  const [styleTransitioning, setStyleTransitioning] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'timeline' | 'both' | 'multitrack' | 'narrative' | 'actorState' | 'budget'>('both')
  const [multiTrack, setMultiTrack] = useState<MultiTrackState | null>(null)
  const [narrativeState, setNarrativeState] = useState<NonlinearNarrativeState | null>(null)
  const [actorState, setActorState] = useState<ActorStateSystemState | null>(null)
  const [showBudgetComparison, setShowBudgetComparison] = useState(false)
  const [budgetLimit, setBudgetLimit] = useState<number | null>(1000000)
  const [budgetLimitInput, setBudgetLimitInput] = useState('100')

  const history = useHistory<Storyboard | null>(null)
  const storyboard = history.state

  const directorModeHook = useDirectorMode(storyboard, (sb) => history.setState(sb))
  const {
    directorMode,
    toggleDirectorMode,
    removeCharacter,
    replaceScene,
    modifyDialogue,
    reorderShots,
    runAnalysis,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,
    revertToBaseline,
    allCharacters,
    allScenes,
    getShotDialogues,
  } = directorModeHook

  const generateTimerRef = useRef<number | null>(null)
  const styleTimerRef = useRef<number | null>(null)
  const debounceTimersRef = useRef<Map<string, number>>(new Map())

  useEffect(() => {
    return () => {
      if (generateTimerRef.current) {
        window.clearTimeout(generateTimerRef.current)
      }
      if (styleTimerRef.current) {
        window.clearTimeout(styleTimerRef.current)
      }
      debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    }
  }, [])

  const handleGenerate = useCallback(() => {
    if (!inputText.trim()) return

    if (generateTimerRef.current) {
      window.clearTimeout(generateTimerRef.current)
    }
    if (styleTimerRef.current) {
      window.clearTimeout(styleTimerRef.current)
      setStyleTransitioning(false)
    }

    debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    debounceTimersRef.current.clear()

    setLoading(true)
    setExpandedShotId(null)
    setActiveShotId(null)

    const currentStyle = directorStyle
    generateTimerRef.current = window.setTimeout(() => {
      const result = generateStoryboard(inputText, currentStyle)
      history.reset(result)
      setLoading(false)
      generateTimerRef.current = null
    }, 1200)
  }, [inputText, directorStyle, history])

  const handleStyleChange = useCallback(
    (newStyle: DirectorStyleType) => {
      if (newStyle === directorStyle) return
      if (loading) return

      setDirectorStyle(newStyle)
      setExpandedShotId(null)

      const currentStoryboard = storyboard
      if (currentStoryboard && currentStoryboard.shots.length > 0) {
        if (styleTimerRef.current) {
          window.clearTimeout(styleTimerRef.current)
        }

        setStyleTransitioning(true)
        styleTimerRef.current = window.setTimeout(() => {
          const updated = applyStyleToStoryboard(currentStoryboard, newStyle)
          history.setState(updated)
          setStyleTransitioning(false)
          styleTimerRef.current = null
        }, 300)
      }
    },
    [directorStyle, loading, storyboard, history],
  )

  const handleToggleShot = useCallback((id: string) => {
    setExpandedShotId((prev) => (prev === id ? null : id))
  }, [])

  const handleRegenerateShot = useCallback(
    (id: string) => {
      if (!storyboard) return
      const newStoryboard = regenerateShot(storyboard, id)
      history.setState(newStoryboard)
      setExpandedShotId(id)
    },
    [storyboard, history],
  )

  const handleDeleteShot = useCallback(
    (id: string) => {
      if (!storyboard || storyboard.shots.length <= 1) return
      const confirmDelete = window.confirm('确定要删除这个镜头吗？此操作可通过撤销恢复。')
      if (!confirmDelete) return
      const newStoryboard = deleteShotService(storyboard, id)
      history.setState(newStoryboard)
      if (expandedShotId === id) setExpandedShotId(null)
      if (activeShotId === id) setActiveShotId(null)
    },
    [storyboard, history, expandedShotId, activeShotId],
  )

  const handleTimelineChange = useCallback(
    (updated: Storyboard) => {
      history.setState(updated, false)
    },
    [history],
  )

  const handleTimelineChangeCommit = useCallback(
    (updated: Storyboard) => {
      history.setState(updated, true)
    },
    [history],
  )

  const handleChartShotClick = useCallback(
    (id: string) => {
      setActiveShotId((prev) => (prev === id ? null : id))
      setExpandedShotId(id)
    },
    [],
  )

  useEffect(() => {
    if (storyboard && storyboard.shots.length > 0) {
      const newMt = generateMultiTrackFromShots(storyboard.shots)
      setMultiTrack(newMt)
    } else {
      setMultiTrack(null)
    }
  }, [storyboard?.shots.map((s: Shot) => s.id + ':' + s.duration + ':' + s.index).join('|')])

  useEffect(() => {
    if (storyboard && storyboard.shots.length > 0) {
      const newNs = createInitialNarrativeState(storyboard.shots)
      setNarrativeState(newNs)
    } else {
      setNarrativeState(null)
    }
  }, [storyboard?.shots.map((s: Shot) => s.id).join('|')])

  useEffect(() => {
    if (storyboard && storyboard.shots.length > 0) {
      const newActorState = buildActorStateFromShots(storyboard.shots)
      setActorState(newActorState)
    } else {
      setActorState(null)
    }
  }, [storyboard?.shots.map((s: Shot) => s.id + ':' + s.content).join('|')])

  const handleMultiTrackChange = useCallback(
    (mt: MultiTrackState) => {
      setMultiTrack(mt)
    },
    [],
  )

  const handleMultiTrackChangeCommit = useCallback(
    (mt: MultiTrackState) => {
      setMultiTrack(mt)
    },
    [],
  )

  const handleRegenerateAll = useCallback(() => {
    if (!inputText.trim()) return

    if (generateTimerRef.current) {
      window.clearTimeout(generateTimerRef.current)
    }
    if (styleTimerRef.current) {
      window.clearTimeout(styleTimerRef.current)
      setStyleTransitioning(false)
    }

    debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    debounceTimersRef.current.clear()

    setLoading(true)
    setExpandedShotId(null)
    setActiveShotId(null)

    const currentStyle = directorStyle
    generateTimerRef.current = window.setTimeout(() => {
      const result = generateStoryboard(inputText, currentStyle)
      history.reset(result)
      setLoading(false)
      generateTimerRef.current = null
    }, 800)
  }, [inputText, directorStyle, history])

  const handleClear = useCallback(() => {
    if (generateTimerRef.current) {
      window.clearTimeout(generateTimerRef.current)
      generateTimerRef.current = null
    }
    if (styleTimerRef.current) {
      window.clearTimeout(styleTimerRef.current)
      styleTimerRef.current = null
    }
    debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    debounceTimersRef.current.clear()

    history.reset(null)
    setExpandedShotId(null)
    setActiveShotId(null)
    setInputText('')
    setDirectorStyle('none')
    setStyleTransitioning(false)
    setLoading(false)
  }, [history])

  const handleUndo = useCallback(() => {
    history.undo()
  }, [history])

  const handleRedo = useCallback(() => {
    history.redo()
  }, [history])

  const gridIsLoading = loading || styleTransitioning
  const hasContent = storyboard && storyboard.shots.length > 0

  return (
    <div className="min-h-screen bg-film-indigo text-white relative overflow-x-hidden">
      <div
        className="fixed inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 10%, rgba(245, 158, 11, 0.15) 0%, transparent 40%), radial-gradient(circle at 80% 80%, rgba(99, 102, 241, 0.15) 0%, transparent 40%)',
        }}
      />
      <div
        className="fixed inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative z-10">
        <Header />
        <TextInputArea
          value={inputText}
          onChange={setInputText}
          onGenerate={handleGenerate}
          loading={loading}
        />
        <DirectorStyleSelector
          selectedStyle={directorStyle}
          onStyleChange={handleStyleChange}
          disabled={loading}
        />

        {gridIsLoading ? (
          <LoadingSpinner />
        ) : (
          <>
            {hasContent && (
              <div className="max-w-7xl mx-auto px-6 mb-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2 bg-white/5 rounded-lg p-1 border border-white/10 flex-wrap">
                    {([
                      { k: 'both', label: '📊 全部视图' },
                      { k: 'timeline', label: '⏱️ 时间轴' },
                      { k: 'multitrack', label: '🎛️ 多轨编辑' },
                      { k: 'narrative', label: '🔄 非线性叙事' },
                      { k: 'actorState', label: '🎭 演员状态' },
                      { k: 'budget', label: '💰 预算系统' },
                      { k: 'grid', label: '🎞️ 卡片视图' },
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
                    <div className="w-px h-6 bg-white/10 mx-1" />
                    <button
                      onClick={toggleDirectorMode}
                      disabled={!hasContent}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                        directorMode.isActive
                          ? 'bg-film-gold text-film-indigo'
                          : hasContent
                          ? 'text-gray-400 hover:text-white hover:bg-white/5'
                          : 'text-gray-600 cursor-not-allowed'
                      }`}
                      title="导演临场改戏模式"
                    >
                      <span>🎬</span>
                      导演模式
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleUndo}
                      disabled={!history.canUndo}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                        history.canUndo
                          ? 'bg-white/10 hover:bg-white/15 border-white/10 hover:border-white/20 text-gray-200 hover:text-white'
                          : 'bg-white/5 border-white/5 text-gray-600 cursor-not-allowed'
                      }`}
                      title="撤销 (Ctrl/Cmd+Z)"
                    >
                      <span>↩️</span>
                      撤销
                    </button>
                    <button
                      onClick={handleRedo}
                      disabled={!history.canRedo}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                        history.canRedo
                          ? 'bg-white/10 hover:bg-white/15 border-white/10 hover:border-white/20 text-gray-200 hover:text-white'
                          : 'bg-white/5 border-white/5 text-gray-600 cursor-not-allowed'
                      }`}
                      title="重做 (Ctrl/Cmd+Shift+Z)"
                    >
                      <span>↪️</span>
                      重做
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className={`${hasContent && directorMode.isActive ? 'max-w-[1400px]' : 'max-w-6xl'} mx-auto px-6 transition-all duration-300`}>
              <div className="flex gap-6">
                <div className={`flex-1 min-w-0 ${directorMode.isActive ? '' : ''}`}>
                  {hasContent && (viewMode === 'both' || viewMode === 'timeline' || viewMode === 'multitrack') && (
                    <section className="mb-6">
                      <EmotionChart
                        shots={storyboard!.shots}
                        onShotClick={handleChartShotClick}
                        activeShotId={activeShotId}
                      />
                    </section>
                  )}

                  {hasContent && (viewMode === 'both' || viewMode === 'timeline') && (
                    <section className="mb-6">
                      <StoryTimeline
                        storyboard={storyboard!}
                        onChange={handleTimelineChange}
                        onChangeCommit={handleTimelineChangeCommit}
                        activeShotId={activeShotId}
                        onActiveShotChange={setActiveShotId}
                        onDeleteShot={handleDeleteShot}
                        onRegenerateShot={handleRegenerateShot}
                      />
                    </section>
                  )}

                  {hasContent && (viewMode === 'both' || viewMode === 'multitrack') && multiTrack && (
                    <section className="mb-6">
                      <MultiTrackEditor
                        multiTrack={multiTrack}
                        shots={storyboard!.shots}
                        onChange={handleMultiTrackChange}
                        onChangeCommit={handleMultiTrackChangeCommit}
                        activeShotId={activeShotId}
                        onActiveShotChange={setActiveShotId}
                      />
                    </section>
                  )}

                  {hasContent && viewMode === 'narrative' && narrativeState && (
                    <section className="mb-6">
                      <NonlinearNarrativeEditor
                        shots={storyboard!.shots}
                        narrativeState={narrativeState}
                        onChange={setNarrativeState}
                        onChangeCommit={setNarrativeState}
                        activeShotId={activeShotId}
                        onActiveShotChange={setActiveShotId}
                      />
                    </section>
                  )}

                  {hasContent && viewMode === 'actorState' && actorState && (
                    <section className="mb-6">
                      <ActorStateSystem
                        shots={storyboard!.shots}
                        actorState={actorState}
                        onChange={setActorState}
                        activeShotId={activeShotId}
                        onActiveShotChange={setActiveShotId}
                      />
                    </section>
                  )}

                  {hasContent && viewMode === 'budget' && (
                    <section className="mb-6">
                      <BudgetSystem
                        shots={storyboard!.shots}
                        onShotClick={handleChartShotClick}
                        activeShotId={activeShotId}
                        onShowComparison={() => setShowBudgetComparison(true)}
                        budgetLimit={budgetLimit}
                        setBudgetLimit={setBudgetLimit}
                        budgetLimitInput={budgetLimitInput}
                        setBudgetLimitInput={setBudgetLimitInput}
                      />
                    </section>
                  )}

                  {(viewMode === 'both' || viewMode === 'grid') && (
                    <ShotGrid
                      storyboard={storyboard}
                      expandedShotId={expandedShotId}
                      onToggleShot={handleToggleShot}
                      onRegenerateShot={handleRegenerateShot}
                      activeShotId={activeShotId}
                      onActiveShotChange={setActiveShotId}
                      onDeleteShot={handleDeleteShot}
                      actorState={actorState}
                    />
                  )}
                </div>

                {directorMode.isActive && hasContent && (
                  <aside className="w-80 flex-shrink-0 space-y-4">
                    <DirectorModePanel
                      isActive={directorMode.isActive}
                      storyboard={storyboard}
                      changes={directorMode.changes}
                      characters={allCharacters}
                      scenes={allScenes}
                      onToggle={toggleDirectorMode}
                      onRemoveCharacter={removeCharacter}
                      onReplaceScene={replaceScene}
                      onModifyDialogue={modifyDialogue}
                      onReorderShots={reorderShots}
                      onRunAnalysis={runAnalysis}
                      getShotDialogues={getShotDialogues}
                      activeShotId={activeShotId}
                      onShotSelect={setActiveShotId}
                    />

                    {directorMode.analysis && (
                      <RiskWarningPanel
                        analysis={directorMode.analysis}
                        onShotClick={(id) => {
                          setActiveShotId(id)
                          setExpandedShotId(id)
                        }}
                      />
                    )}

                    <SnapshotManager
                      snapshots={directorMode.snapshots}
                      activeSnapshotId={directorMode.activeSnapshotId}
                      onCreateSnapshot={createSnapshot}
                      onRestoreSnapshot={restoreSnapshot}
                      onDeleteSnapshot={deleteSnapshot}
                      onRevertToBaseline={revertToBaseline}
                      hasChanges={directorMode.changes.length > 0}
                    />
                  </aside>
                )}
              </div>
            </div>
          </>
        )}

        <ActionBar
          storyboard={storyboard}
          onRegenerateAll={handleRegenerateAll}
          onClear={handleClear}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />
      </div>

      {showBudgetComparison && storyboard && (
        <BudgetComparisonView
          currentStoryboard={storyboard}
          onClose={() => setShowBudgetComparison(false)}
          onSelectStoryboard={(sb) => {
            history.setState(sb)
            setDirectorStyle(sb.directorStyle)
          }}
        />
      )}
    </div>
  )
}
