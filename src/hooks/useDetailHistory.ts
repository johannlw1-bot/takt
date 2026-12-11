import { useCallback, useEffect, useState } from 'react'

interface DetailState {
  /** Marks history entries of this app (key from its former name, "takt"). */
  takt: 'detail'
  tripId: number
}

const detailOf = (state: unknown): number | null =>
  (state as DetailState | null)?.takt === 'detail' ? (state as DetailState).tripId : null

/**
 * The open trip detail as a browser history entry, so the system back gesture / button
 * returns to the globe.
 */
export function useDetailHistory() {
  const [tripId, setTripId] = useState<number | null>(() => detailOf(history.state))

  useEffect(() => {
    const onPop = (e: PopStateEvent) => setTripId(detailOf(e.state))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const open = useCallback((id: number) => {
    const state: DetailState = { takt: 'detail', tripId: id }
    // Switching trips inside the detail view does not stack up history entries.
    if (detailOf(history.state) != null) history.replaceState(state, '')
    else history.pushState(state, '')
    setTripId(id)
  }, [])

  const close = useCallback(() => {
    if (detailOf(history.state) != null) history.back()
    else setTripId(null)
  }, [])

  return { tripId, open, close }
}
