import { useCallback, useRef, useState } from 'react'
import { planTrip, type MotisItinerary, type PlanQuery } from '../api/transitous'
import { transitLegs } from '../lib/itinerary'

export type ConnectionStatus = 'idle' | 'loading' | 'done' | 'offline' | 'error'

/** Connection search. Requests only happen on explicit user action (search / later). */
export function useConnections() {
  const [itineraries, setItineraries] = useState<MotisItinerary[]>([])
  const [status, setStatus] = useState<ConnectionStatus>('idle')
  const [nextCursor, setNextCursor] = useState<string>()
  const query = useRef<PlanQuery | null>(null)
  const controller = useRef<AbortController | null>(null)

  const run = useCallback(async (q: PlanQuery, append: boolean) => {
    if (!navigator.onLine) return setStatus('offline')
    controller.current?.abort()
    const ctrl = (controller.current = new AbortController())
    setStatus('loading')
    try {
      const plan = await planTrip(q, ctrl.signal)
      // Only itineraries with at least one public transport leg are trips.
      const found = plan.itineraries.filter((it) => transitLegs(it).length > 0)
      setItineraries((prev) => (append ? [...prev, ...found] : found))
      setNextCursor(plan.nextPageCursor)
      setStatus('done')
    } catch (err) {
      if (ctrl.signal.aborted) return
      setStatus(navigator.onLine ? 'error' : 'offline')
      console.warn('Connection search failed', err)
    }
  }, [])

  const search = useCallback(
    (q: PlanQuery) => {
      query.current = q
      setItineraries([])
      return run(q, false)
    },
    [run],
  )

  const loadLater = useCallback(() => {
    if (query.current && nextCursor) return run({ ...query.current, pageCursor: nextCursor }, true)
  }, [run, nextCursor])

  return { itineraries, status, hasMore: Boolean(nextCursor), search, loadLater }
}
