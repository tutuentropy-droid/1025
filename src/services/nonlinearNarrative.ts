import type {
  Shot,
  Act,
  TimelineShot,
  NarrativeModeType,
  NonlinearNarrativeState,
  AudienceUnderstandingPath,
  AudiencePathNode,
  AudiencePathConnection,
} from '@/types'

const DEFAULT_ACTS: Omit<Act, 'shotIds'>[] = [
  { id: 'act1', label: '第一幕 · 建置', description: '介绍人物、背景、初始状态', color: '#60a5fa' },
  { id: 'act2', label: '第二幕 · 对抗', description: '主要冲突、情节发展', color: '#fbbf24' },
  { id: 'climax', label: '高潮段落', description: '情绪最高点、关键转折', color: '#ef4444' },
  { id: 'act3', label: '第三幕 · 结局', description: '冲突解决、人物归宿', color: '#34d399' },
]

export function createInitialNarrativeState(shots: Shot[]): NonlinearNarrativeState {
  const timelineShots: TimelineShot[] = shots.map((shot, i) => ({
    shotId: shot.id,
    realTimeIndex: i,
    viewingOrderIndex: i,
    realTimeOffset: 0,
    viewingOffset: 0,
  }))

  const acts: Act[] = DEFAULT_ACTS.map((act) => ({ ...act, shotIds: [] }))
  if (shots.length > 0) {
    const n = shots.length
    const act1End = Math.ceil(n * 0.25)
    const act2End = Math.ceil(n * 0.6)
    const climaxEnd = Math.ceil(n * 0.8)

    acts[0].shotIds = shots.slice(0, act1End).map((s) => s.id)
    acts[1].shotIds = shots.slice(act1End, act2End).map((s) => s.id)
    acts[2].shotIds = shots.slice(act2End, climaxEnd).map((s) => s.id)
    acts[3].shotIds = shots.slice(climaxEnd).map((s) => s.id)
  }

  return {
    mode: 'linear',
    timelineShots,
    acts,
    activeTimeline: 'both',
  }
}

export function applyNarrativeMode(
  state: NonlinearNarrativeState,
  mode: NarrativeModeType,
  _shots: Shot[],
): NonlinearNarrativeState {
  const timelineShots = state.timelineShots.map((ts) => ({ ...ts }))

  switch (mode) {
    case 'linear': {
      timelineShots.sort((a, b) => a.realTimeIndex - b.realTimeIndex)
      timelineShots.forEach((ts, i) => {
        ts.viewingOrderIndex = i
      })
      break
    }
    case 'flashback': {
      const mid = Math.ceil(timelineShots.length / 2)
      const firstHalf = timelineShots.slice(0, mid).sort((a, b) => a.realTimeIndex - b.realTimeIndex)
      const secondHalf = timelineShots.slice(mid).sort((a, b) => b.realTimeIndex - a.realTimeIndex)
      const reordered = [...firstHalf, ...secondHalf]
      reordered.forEach((ts, i) => {
        ts.viewingOrderIndex = i
      })
      break
    }
    case 'in media res': {
      const climaxStart = Math.floor(timelineShots.length * 0.6)
      const climaxPart = timelineShots
        .filter((_, i) => i >= climaxStart)
        .sort((a, b) => a.realTimeIndex - b.realTimeIndex)
      const buildUpPart = timelineShots
        .filter((_, i) => i < climaxStart)
        .sort((a, b) => a.realTimeIndex - b.realTimeIndex)
      const reordered = [...climaxPart, ...buildUpPart]
      reordered.forEach((ts, i) => {
        ts.viewingOrderIndex = i
      })
      break
    }
    case 'nonlinear': {
      const shuffled = [...timelineShots]
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      }
      shuffled.forEach((ts, i) => {
        ts.viewingOrderIndex = i
      })
      break
    }
    case 'multiple timelines': {
      const even = timelineShots.filter((_, i) => i % 2 === 0)
      const odd = timelineShots.filter((_, i) => i % 2 !== 0)
      const interleaved: TimelineShot[] = []
      const maxLen = Math.max(even.length, odd.length)
      for (let i = 0; i < maxLen; i++) {
        if (i < even.length) interleaved.push(even[i])
        if (i < odd.length) interleaved.push(odd[i])
      }
      interleaved.forEach((ts, i) => {
        ts.viewingOrderIndex = i
      })
      break
    }
  }

  return { ...state, mode, timelineShots }
}

export function reorderViewingOrder(
  state: NonlinearNarrativeState,
  fromIndex: number,
  toIndex: number,
): NonlinearNarrativeState {
  const timelineShots = [...state.timelineShots]
  timelineShots.sort((a, b) => a.viewingOrderIndex - b.viewingOrderIndex)

  const [moved] = timelineShots.splice(fromIndex, 1)
  timelineShots.splice(toIndex, 0, moved)

  timelineShots.forEach((ts, i) => {
    ts.viewingOrderIndex = i
  })

  return { ...state, timelineShots }
}

export function moveShotToAct(
  state: NonlinearNarrativeState,
  shotId: string,
  targetActId: string,
): NonlinearNarrativeState {
  const newActs = state.acts.map((act) => ({
    ...act,
    shotIds: act.shotIds.filter((id) => id !== shotId),
  }))

  const targetAct = newActs.find((a) => a.id === targetActId)
  if (targetAct) {
    targetAct.shotIds.push(shotId)
  }

  return { ...state, acts: newActs }
}

export function addAct(
  state: NonlinearNarrativeState,
  label: string,
  color: string,
): NonlinearNarrativeState {
  const newAct: Act = {
    id: `act-${Date.now()}`,
    label,
    description: '',
    color,
    shotIds: [],
  }
  return { ...state, acts: [...state.acts, newAct] }
}

export function removeAct(state: NonlinearNarrativeState, actId: string): NonlinearNarrativeState {
  if (state.acts.length <= 1) return state
  const remainingActs = state.acts.filter((a) => a.id !== actId)
  const removedAct = state.acts.find((a) => a.id === actId)
  if (removedAct && remainingActs.length > 0) {
    remainingActs[0].shotIds.push(...removedAct.shotIds)
  }
  return { ...state, acts: remainingActs }
}

export function toggleActCollapse(state: NonlinearNarrativeState, actId: string): NonlinearNarrativeState {
  return {
    ...state,
    acts: state.acts.map((a) =>
      a.id === actId ? { ...a, collapsed: !a.collapsed } : a,
    ),
  }
}

export function generateAudiencePath(
  shots: Shot[],
  state: NonlinearNarrativeState,
): AudienceUnderstandingPath {
  const viewingOrder = [...state.timelineShots].sort(
    (a, b) => a.viewingOrderIndex - b.viewingOrderIndex,
  )

  const nodes: AudiencePathNode[] = []
  const connections: AudiencePathConnection[] = []

  let understandingLevel = 20
  let maxIntensity = 0

  viewingOrder.forEach((ts, i) => {
    const shot = shots.find((s) => s.id === ts.shotId)
    if (!shot) return

    const progress = i / Math.max(1, viewingOrder.length - 1)
    const isClimax = i === Math.floor(viewingOrder.length * 0.7)
    const isEnd = i === viewingOrder.length - 1
    const isStart = i === 0

    let type: AudiencePathNode['type'] = 'normal'
    if (isStart) type = 'mystery'
    else if (isClimax) type = 'climax'
    else if (isEnd) type = 'resolution'
    else if (shot.emotionIntensity > 70) type = 'turning point'
    else if (shot.emotionIntensity < 30 && i < viewingOrder.length / 2) type = 'mystery'

    const realTimeProgress = ts.realTimeIndex / Math.max(1, shots.length - 1)
    const confusionFactor = Math.abs(progress - realTimeProgress) * 30

    if (i > 0) {
      understandingLevel = Math.min(
        100,
        understandingLevel + 8 - confusionFactor * 0.3,
      )
    }

    if (isEnd) {
      understandingLevel = Math.max(understandingLevel, 85)
    }

    maxIntensity = Math.max(maxIntensity, shot.emotionIntensity)

    nodes.push({
      id: `node-${ts.shotId}`,
      shotId: ts.shotId,
      label: `镜头 ${ts.realTimeIndex + 1}`,
      x: i,
      y: 100 - understandingLevel,
      type,
      understandingLevel,
      emotionalIntensity: shot.emotionIntensity,
    })
  })

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1]
    const curr = nodes[i]
    const prevTs = viewingOrder[i - 1]
    const currTs = viewingOrder[i]

    const isFlashback = currTs.realTimeIndex < prevTs.realTimeIndex
    const isJump = Math.abs(currTs.realTimeIndex - prevTs.realTimeIndex) > 1

    let connType: AudiencePathConnection['type'] = 'chronological'
    if (isFlashback) connType = 'flashback'
    else if (isJump) connType = 'causal'

    connections.push({
      from: prev.id,
      to: curr.id,
      type: connType,
      curved: isFlashback || isJump,
    })
  }

  const totalJumps = connections.filter((c) => c.type !== 'chronological').length
  const overallComplexity = Math.min(100, 20 + totalJumps * 15 + (state.mode !== 'linear' ? 20 : 0))
  const mysteryScore = Math.round(
    nodes.filter((n) => n.type === 'mystery').length * 15 + (state.mode !== 'linear' ? 20 : 0),
  )
  const satisfactionScore = Math.round(
    nodes[nodes.length - 1]?.understandingLevel ?? 50,
  )

  return {
    nodes,
    connections,
    overallComplexity: Math.min(100, overallComplexity),
    mysteryScore: Math.min(100, mysteryScore),
    satisfactionScore,
  }
}

export const NARRATIVE_MODES: {
  type: NarrativeModeType
  label: string
  icon: string
  description: string
  example: string
}[] = [
  {
    type: 'linear',
    label: '线性叙事',
    icon: '➡️',
    description: '按照真实时间顺序讲述故事',
    example: '适合经典三幕式结构',
  },
  {
    type: 'flashback',
    label: '倒叙结构',
    icon: '⏪',
    description: '从中间开始，后半段闪回过去',
    example: '前半段现在，后半段回忆',
  },
  {
    type: 'in media res',
    label: '从中间开始',
    icon: '🎬',
    description: '从高潮切入，再回溯前因',
    example: '经典"从中间开始"叙事',
  },
  {
    type: 'nonlinear',
    label: '碎片化叙事',
    icon: '🧩',
    description: '打乱时间顺序，观众自行拼图',
    example: '如《记忆碎片》风格',
  },
  {
    type: 'multiple timelines',
    label: '多时间线',
    icon: '🔀',
    description: '多条时间线交叉推进',
    example: '如《云图》风格',
  },
]

export function getActForShot(state: NonlinearNarrativeState, shotId: string): Act | undefined {
  return state.acts.find((a) => a.shotIds.includes(shotId))
}

export function getShotByRealTimeIndex(
  state: NonlinearNarrativeState,
  index: number,
): TimelineShot | undefined {
  return state.timelineShots.find((ts) => ts.realTimeIndex === index)
}

export function getShotByViewingIndex(
  state: NonlinearNarrativeState,
  index: number,
): TimelineShot | undefined {
  return state.timelineShots.find((ts) => ts.viewingOrderIndex === index)
}
