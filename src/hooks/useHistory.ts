import { useState, useCallback, useRef } from 'react'

interface UseHistoryReturn<T> {
  state: T
  canUndo: boolean
  canRedo: boolean
  setState: (newState: T, commit?: boolean) => void
  reset: (newState: T) => void
  undo: () => void
  redo: () => void
}

export function useHistory<T>(initialState: T): UseHistoryReturn<T> {
  const [state, setStateInternal] = useState<T>(initialState)
  const pastRef = useRef<T[]>([])
  const futureRef = useRef<T[]>([])
  const [, forceUpdate] = useState(0)

  const canUndo = pastRef.current.length > 0
  const canRedo = futureRef.current.length > 0

  const setState = useCallback((newState: T, commit: boolean = true) => {
    if (commit) {
      pastRef.current.push(state)
      futureRef.current = []
    }
    setStateInternal(newState)
    forceUpdate((v) => v + 1)
  }, [state])

  const reset = useCallback((newState: T) => {
    pastRef.current = []
    futureRef.current = []
    setStateInternal(newState)
    forceUpdate((v) => v + 1)
  }, [])

  const undo = useCallback(() => {
    if (pastRef.current.length === 0) return
    const previous = pastRef.current.pop()!
    futureRef.current.push(state)
    setStateInternal(previous)
    forceUpdate((v) => v + 1)
  }, [state])

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) return
    const next = futureRef.current.pop()!
    pastRef.current.push(state)
    setStateInternal(next)
    forceUpdate((v) => v + 1)
  }, [state])

  return { state, canUndo, canRedo, setState, reset, undo, redo }
}
