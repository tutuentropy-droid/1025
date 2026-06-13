import { useState, useCallback } from 'react'
import type { Storyboard } from '@/types'
import { generateStoryboard, regenerateShot } from '@/services/storyboardGenerator'
import { Header } from '@/components/Header'
import { TextInputArea } from '@/components/TextInputArea'
import { ShotGrid } from '@/components/ShotGrid'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ActionBar } from '@/components/ActionBar'

export function App() {
  const [inputText, setInputText] = useState('')
  const [storyboard, setStoryboard] = useState<Storyboard | null>(null)
  const [loading, setLoading] = useState(false)
  const [expandedShotId, setExpandedShotId] = useState<string | null>(null)

  const handleGenerate = useCallback(() => {
    if (!inputText.trim()) return

    setLoading(true)
    setExpandedShotId(null)

    setTimeout(() => {
      const result = generateStoryboard(inputText)
      setStoryboard(result)
      setLoading(false)
    }, 1200)
  }, [inputText])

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
    setLoading(true)
    setExpandedShotId(null)
    setTimeout(() => {
      const result = generateStoryboard(inputText)
      setStoryboard(result)
      setLoading(false)
    }, 800)
  }, [inputText])

  const handleClear = useCallback(() => {
    setStoryboard(null)
    setExpandedShotId(null)
    setInputText('')
  }, [])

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
        {loading ? (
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
