import { useState, useCallback, useRef, useEffect } from 'react'
import type { Storyboard, DirectorStyleType } from '@/types'
import {
  generateStoryboard,
  regenerateShot,
  applyStyleToStoryboard,
} from '@/services/storyboardGenerator'
import { Header } from '@/components/Header'
import { TextInputArea } from '@/components/TextInputArea'
import { DirectorStyleSelector } from '@/components/DirectorStyleSelector'
import { ShotGrid } from '@/components/ShotGrid'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ActionBar } from '@/components/ActionBar'

export function App() {
  const [inputText, setInputText] = useState('')
  const [storyboard, setStoryboard] = useState<Storyboard | null>(null)
  const [loading, setLoading] = useState(false)
  const [expandedShotId, setExpandedShotId] = useState<string | null>(null)
  const [directorStyle, setDirectorStyle] = useState<DirectorStyleType>('none')
  const [styleTransitioning, setStyleTransitioning] = useState(false)

  const generateTimerRef = useRef<number | null>(null)
  const styleTimerRef = useRef<number | null>(null)
  const storyboardRef = useRef<Storyboard | null>(null)

  useEffect(() => {
    storyboardRef.current = storyboard
  }, [storyboard])

  useEffect(() => {
    return () => {
      if (generateTimerRef.current) {
        window.clearTimeout(generateTimerRef.current)
      }
      if (styleTimerRef.current) {
        window.clearTimeout(styleTimerRef.current)
      }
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

    setLoading(true)
    setExpandedShotId(null)

    const currentStyle = directorStyle
    generateTimerRef.current = window.setTimeout(() => {
      const result = generateStoryboard(inputText, currentStyle)
      setStoryboard(result)
      storyboardRef.current = result
      setLoading(false)
      generateTimerRef.current = null
    }, 1200)
  }, [inputText, directorStyle])

  const handleStyleChange = useCallback(
    (newStyle: DirectorStyleType) => {
      if (newStyle === directorStyle) return
      if (loading) return

      setDirectorStyle(newStyle)
      setExpandedShotId(null)

      const currentStoryboard = storyboardRef.current
      if (currentStoryboard && currentStoryboard.shots.length > 0) {
        if (styleTimerRef.current) {
          window.clearTimeout(styleTimerRef.current)
        }

        setStyleTransitioning(true)
        styleTimerRef.current = window.setTimeout(() => {
          const updated = applyStyleToStoryboard(currentStoryboard, newStyle)
          setStoryboard(updated)
          storyboardRef.current = updated
          setStyleTransitioning(false)
          styleTimerRef.current = null
        }, 300)
      }
    },
    [directorStyle, loading],
  )

  const handleToggleShot = useCallback((id: string) => {
    setExpandedShotId((prev) => (prev === id ? null : id))
  }, [])

  const handleRegenerateShot = useCallback((id: string) => {
    if (!storyboard) return
    const newStoryboard = regenerateShot(storyboard, id)
    setStoryboard(newStoryboard)
    setExpandedShotId(id)
  }, [storyboard])

  const handleRegenerateAll = useCallback(() => {
    if (!inputText.trim()) return

    if (generateTimerRef.current) {
      window.clearTimeout(generateTimerRef.current)
    }
    if (styleTimerRef.current) {
      window.clearTimeout(styleTimerRef.current)
      setStyleTransitioning(false)
    }

    setLoading(true)
    setExpandedShotId(null)

    const currentStyle = directorStyle
    generateTimerRef.current = window.setTimeout(() => {
      const result = generateStoryboard(inputText, currentStyle)
      setStoryboard(result)
      storyboardRef.current = result
      setLoading(false)
      generateTimerRef.current = null
    }, 800)
  }, [inputText, directorStyle])

  const handleClear = useCallback(() => {
    if (generateTimerRef.current) {
      window.clearTimeout(generateTimerRef.current)
      generateTimerRef.current = null
    }
    if (styleTimerRef.current) {
      window.clearTimeout(styleTimerRef.current)
      styleTimerRef.current = null
    }

    setStoryboard(null)
    storyboardRef.current = null
    setExpandedShotId(null)
    setInputText('')
    setDirectorStyle('none')
    setStyleTransitioning(false)
    setLoading(false)
  }, [])

  const gridIsLoading = loading || styleTransitioning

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
          <ShotGrid
            storyboard={storyboard}
            expandedShotId={expandedShotId}
            onToggleShot={handleToggleShot}
            onRegenerateShot={handleRegenerateShot}
          />
        )}
        <ActionBar
          storyboard={storyboard}
          onRegenerateAll={handleRegenerateAll}
          onClear={handleClear}
        />
      </div>
    </div>
  )
}
