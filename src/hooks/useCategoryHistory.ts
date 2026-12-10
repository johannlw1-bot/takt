import { useCallback, useEffect, useState } from 'react'
import type { TransportMode } from '../types/transit'

interface CategoryState {
  /** Marks history entries of this app (key from its former name, "takt"). */
  takt: 'category'
  mode: TransportMode
}

const categoryOf = (state: unknown): TransportMode | null =>
  (state as CategoryState | null)?.takt === 'category' ? (state as CategoryState).mode : null

/**
 * The open passport category as a browser history entry, so the system back gesture / button
 * returns to the passport overview. Like useDetailHistory, for a different view.
 */
export function useCategoryHistory() {
  const [mode, setMode] = useState<TransportMode | null>(() => categoryOf(history.state))

  useEffect(() => {
    const onPop = (e: PopStateEvent) => setMode(categoryOf(e.state))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const open = useCallback((next: TransportMode) => {
    history.pushState({ takt: 'category', mode: next } satisfies CategoryState, '')
    setMode(next)
  }, [])

  const close = useCallback(() => {
    if (categoryOf(history.state) != null) history.back()
    else setMode(null)
  }, [])

  return { mode, open, close }
}
