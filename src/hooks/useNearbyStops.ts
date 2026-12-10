import { useRef, useState } from 'react'
import { haversineKm } from '../lib/geo'
import { transitousStopsNear } from '../providers/stops/transitousStops'
import type { StopCandidate } from '../providers/types'

export type NearbyStatus = 'idle' | 'locating' | 'loading' | 'done' | 'denied' | 'offline' | 'error'
export interface NearbyStop {
  stop: StopCandidate
  /** Meters from where you are. */
  meters: number
}

/**
 * Stops near you, asked for only when you tap (the position is used once and never stored).
 * Every failure has its own status, so the UI can offer the search instead.
 */
export function useNearbyStops() {
  const [status, setStatus] = useState<NearbyStatus>('idle')
  const [stops, setStops] = useState<NearbyStop[]>([])
  const abort = useRef<AbortController | null>(null)

  const locate = () => {
    if (!navigator.onLine) return setStatus('offline')
    if (!('geolocation' in navigator)) return setStatus('denied')
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        abort.current?.abort()
        abort.current = new AbortController()
        setStatus('loading')
        try {
          const found = await transitousStopsNear(coords.latitude, coords.longitude, abort.current.signal)
          const here: [number, number] = [coords.longitude, coords.latitude]
          setStops(
            found
              .map((stop) => ({ stop, meters: Math.round(haversineKm(here, [stop.lon, stop.lat]) * 1000) }))
              .sort((a, b) => a.meters - b.meters)
              .slice(0, 6),
          )
          setStatus('done')
        } catch {
          setStatus(navigator.onLine ? 'error' : 'offline')
        }
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    )
  }

  return { status, stops, locate }
}
