import { useEffect, useState } from 'react'
import { stopTimes } from '../api/transitous'
import { BOARD_PAST_MIN, departureBoard, type Departure } from '../lib/checkIn'
import { transitousStopsNear } from '../providers/stops/transitousStops'
import type { StopCandidate } from '../providers/types'

export type DeparturesStatus = 'loading' | 'done' | 'offline' | 'error'

/** How many departures to ask for: enough for the hour ahead at a busy station. */
const ASK = 60

/**
 * The departure board of a stop, from a few minutes ago to an hour ahead. A stop only
 * OpenStreetMap knows is looked up as the nearest Transitous stop first.
 */
export function useDepartures(stop: StopCandidate | null) {
  const [status, setStatus] = useState<DeparturesStatus>('loading')
  const [departures, setDepartures] = useState<Departure[]>([])

  useEffect(() => {
    if (!stop) return
    const ctrl = new AbortController()
    const load = async () => {
      setStatus('loading')
      try {
        const id = stop.transitousId ?? (await transitousStopsNear(stop.lat, stop.lon, ctrl.signal))[0]?.transitousId
        if (!id) {
          setDepartures([])
          return setStatus('done')
        }
        // Whole minutes, so asking again within the minute is answered from the cache.
        const now = new Date()
        const since = new Date(Math.floor((now.getTime() - BOARD_PAST_MIN * 60_000) / 60_000) * 60_000)
        const board = await stopTimes(id, since.toISOString(), ASK, ctrl.signal)
        setDepartures(departureBoard(board.stopTimes, now))
        setStatus('done')
      } catch {
        if (!ctrl.signal.aborted) setStatus(navigator.onLine ? 'error' : 'offline')
      }
    }
    void load()
    return () => ctrl.abort()
  }, [stop])

  return { status, departures }
}
