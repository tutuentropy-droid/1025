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
}

export interface Storyboard {
  shots: Shot[]
  originalText: string
  createdAt: Date
}
