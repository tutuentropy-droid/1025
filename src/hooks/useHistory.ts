import { useState, useCallback, useRef, useEffect } from 'react'

export interface HistoryState<T> {
  past: T[]
  present: T
  future: T[]
}

export interface UseHistoryReturn<T> {
  state: T
  setState: (newState: T | ((prev: T) => T), recordHistory?: boolean) => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  reset: (initialState: T) => void
}

const MAX_HISTORY = 100

export function useHistory<T>(initialState: T): UseHistoryReturn<T> {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    present: initialState,
    future: [],
  })

  const historyRef = useRef(history)
  historyRef.current = history

  const setState = useCallback(
    (newState: T | ((prev: T) => T), recordHistory = true) => {
      setHistory((prev) => {
        const resolvedState =
          typeof newState === 'function' ? (newState as (p: T) => T)(prev.present) : newState

        if (JSON.stringify(resolvedState) === JSON.stringify(prev.present)) {
          return prev
        }

        if (!recordHistory) {
          return { ...prev, present: resolvedState }
        }

        const newPast = [...prev.past, prev.present]
        if (newPast.length > MAX_HISTORY) {
          newPast.shift()
        }

        return {
          past: newPast,
          present: resolvedState,
          future: [],
        }
      })
    },
    [],
  )

  const undo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev

      const newPast = [...prev.past]
      const previous = newPast.pop() as T

      return {
        past: newPast,
        present: previous,
        future: [prev.present, ...prev.future],
      }
    })
  }, [])

  const redo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev

      const newFuture = [...prev.future]
      const next = newFuture.shift() as T

      return {
        past: [...prev.past, prev.present],
        present: next,
        future: newFuture,
      }
    })
  }, [])

  const reset = useCallback((initialState: T) => {
    setHistory({
      past: [],
      present: initialState,
      future: [],
    })
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const modifier = isMac ? e.metaKey : e.ctrlKey

      if (modifier && !e.shiftKey && e.key === 'z') {
        e.preventDefault()
        undo()
      }

      if (modifier && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [undo, redo])

  return {
    state: history.present,
    setState,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    reset,
  }
}
