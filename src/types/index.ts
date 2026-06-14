export type EmotionType =
  | 'joy'
  | 'sadness'
  | 'anger'
  | 'fear'
  | 'tension'
  | 'peace'
  | 'love'
  | 'surprise'
  | 'mystery'
  | 'hope'

export type ShotSizeType = 'closeUp' | 'medium' | 'long' | 'extremeCloseUp' | 'extremeLong'

export type ColorSchemeType =
  | 'warm'
  | 'cool'
  | 'neutral'
  | 'highContrast'
  | 'monochrome'
  | 'pastel'
  | 'noir'

export type CameraMoveType =
  | 'static'
  | 'pan'
  | 'tilt'
  | 'dolly'
  | 'tracking'
  | 'crane'
  | 'handheld'
  | 'zoom'
  | 'aerial'

export type DirectorStyleType =
  | 'none'
  | 'wongKarWai'
  | 'nolan'
  | 'miyazaki'
  | 'cyberpunk'
  | 'filmNoir'

export interface Emotion {
  type: EmotionType
  label: string
  keywords: string[]
  color: string
  description: string
}

export interface ShotSize {
  type: ShotSizeType
  label: string
  description: string
  useCases: string[]
}

export interface ColorScheme {
  type: ColorSchemeType
  label: string
  colors: string[]
  description: string
  emotions: EmotionType[]
}

export interface CameraMove {
  type: CameraMoveType
  label: string
  description: string
  emotions: EmotionType[]
}

export interface DirectorStyle {
  type: DirectorStyleType
  label: string
  icon: string
  description: string
  tags: string[]
  shotSizeWeights: Partial<Record<ShotSizeType, number>>
  colorSchemeWeights: Partial<Record<ColorSchemeType, number>>
  cameraMoveWeights: Partial<Record<CameraMoveType, number>>
  emotionWeights: Partial<Record<EmotionType, number>>
}

export interface Shot {
  id: string
  index: number
  content: string
  emotion: EmotionType
  emotionLabel: string
  shotSize: ShotSizeType
  shotSizeLabel: string
  colorScheme: ColorSchemeType
  colorSchemeLabel: string
  cameraMove: CameraMoveType
  cameraMoveLabel: string
  duration: number
  emotionIntensity: number
}

export type TrackType = 'visual' | 'dialogue' | 'bgm' | 'sfx'

export interface TrackItem {
  id: string
  shotId: string
  trackType: TrackType
  startTime: number
  duration: number
  content: string
  color: string
  locked: boolean
  muted: boolean
}

export interface MultiTrackState {
  visual: TrackItem[]
  dialogue: TrackItem[]
  bgm: TrackItem[]
  sfx: TrackItem[]
}

export interface Storyboard {
  shots: Shot[]
  originalText: string
  createdAt: Date
  directorStyle: DirectorStyleType
  multiTrack?: MultiTrackState
}

export type NarrativeModeType = 'linear' | 'flashback' | 'in media res' | 'nonlinear' | 'multiple timelines'

export interface Act {
  id: string
  label: string
  description: string
  color: string
  shotIds: string[]
  collapsed?: boolean
}

export interface TimelineShot {
  shotId: string
  realTimeIndex: number
  viewingOrderIndex: number
  realTimeOffset: number
  viewingOffset: number
  actId?: string
}

export interface NonlinearNarrativeState {
  mode: NarrativeModeType
  timelineShots: TimelineShot[]
  acts: Act[]
  activeTimeline: 'real' | 'viewing' | 'both'
}

export interface AudiencePathNode {
  id: string
  shotId: string
  label: string
  x: number
  y: number
  type: 'reveal' | 'mystery' | 'turning point' | 'climax' | 'resolution' | 'normal'
  understandingLevel: number
  emotionalIntensity: number
}

export interface AudiencePathConnection {
  from: string
  to: string
  type: 'chronological' | 'causal' | 'thematic' | 'flashback'
  curved?: boolean
}

export interface AudienceUnderstandingPath {
  nodes: AudiencePathNode[]
  connections: AudiencePathConnection[]
  overallComplexity: number
  mysteryScore: number
  satisfactionScore: number
}

export type CharacterEmotionType =
  | 'calm'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'fearful'
  | 'anxious'
  | 'determined'
  | 'confused'
  | 'desperate'
  | 'relieved'

export interface CharacterState {
  clothing: string
  injury: string
  age: number
  emotion: CharacterEmotionType
  props: string[]
}

export interface CharacterStateChange {
  shotId: string
  shotIndex: number
  characterId: string
  previousState: CharacterState
  newState: CharacterState
  changeDescription: string
  timestamp: number
}

export interface Character {
  id: string
  name: string
  color: string
  initialState: CharacterState
  statesByShot: Map<string, CharacterState>
}

export type RelationshipType = 'ally' | 'rival' | 'lover' | 'family' | 'mentor' | 'stranger' | 'enemy'

export interface CharacterRelationship {
  characterA: string
  characterB: string
  type: RelationshipType
  intensity: number
  interactions: number
  lastInteractionShotId: string | null
}

export interface ActorStateSystemState {
  characters: Character[]
  stateChanges: CharacterStateChange[]
  relationships: CharacterRelationship[]
}

export type DirectorChangeType =
  | 'removeCharacter'
  | 'replaceScene'
  | 'modifyDialogue'
  | 'reorderShots'
  | 'modifyShotContent'
  | 'modifyEmotion'
  | 'modifyShotSize'

export interface DirectorChangeAction {
  id: string
  type: DirectorChangeType
  shotId?: string
  timestamp: number
  description: string
  metadata: Record<string, any>
}

export type ImpactSeverity = 'low' | 'medium' | 'high' | 'critical'

export interface ImpactedShot {
  shotId: string
  shotIndex: number
  reasons: string[]
  severity: ImpactSeverity
  suggestion?: string
}

export interface DirectorChangeAnalysis {
  changes: DirectorChangeAction[]
  impactedShots: ImpactedShot[]
  overallRisk: ImpactSeverity
  summary: string
  suggestedAdjustments: string[]
  continuityWarnings: string[]
}

export interface DirectorSnapshot {
  id: string
  name: string
  timestamp: number
  storyboard: Storyboard
  changes: DirectorChangeAction[]
  note?: string
}

export interface DirectorModeState {
  isActive: boolean
  baselineStoryboard: Storyboard | null
  changes: DirectorChangeAction[]
  analysis: DirectorChangeAnalysis | null
  snapshots: DirectorSnapshot[]
  activeSnapshotId: string | null
}

export type SceneScaleType = 'small' | 'medium' | 'large' | 'epic'

export type LightingDemandType = 'basic' | 'standard' | 'professional' | 'cinematic'

export type CostumeComplexityType = 'simple' | 'moderate' | 'complex' | 'elaborate'

export type VFXDemandType = 'none' | 'minimal' | 'moderate' | 'heavy'

export interface ShotBudgetFactors {
  actorCount: number
  sceneScale: SceneScaleType
  lightingDemand: LightingDemandType
  costumeComplexity: CostumeComplexityType
  vfxDemand: VFXDemandType
}

export interface ShotBudgetBreakdown {
  actorCost: number
  locationCost: number
  lightingCost: number
  costumeCost: number
  vfxCost: number
  crewCost: number
  equipmentCost: number
}

export interface ShotBudget {
  shotId: string
  shotIndex: number
  factors: ShotBudgetFactors
  breakdown: ShotBudgetBreakdown
  total: number
}

export interface BudgetTrendPoint {
  shotIndex: number
  cumulativeBudget: number
  shotBudget: number
  timestamp: number
}

export interface BudgetSuggestion {
  id: string
  type: 'actor' | 'location' | 'lighting' | 'costume' | 'vfx' | 'crew'
  description: string
  currentCost: number
  suggestedCost: number
  savings: number
  impact: 'low' | 'medium' | 'high'
  shotIds: string[]
}

export interface BudgetState {
  shotBudgets: ShotBudget[]
  totalBudget: number
  budgetLimit: number | null
  trendHistory: BudgetTrendPoint[]
  suggestions: BudgetSuggestion[]
  isOverBudget: boolean
  overBudgetAmount: number
}

export interface BudgetComparisonItem {
  id: string
  name: string
  storyboard: Storyboard
  budgetState: BudgetState
  createdAt: number
}

export interface BudgetComparisonState {
  items: BudgetComparisonItem[]
  activeItemIds: string[]
}
