import { useEffect, useState } from 'react'

/**
 * The user's rough position, but only if location access was already granted: Transitly never asks
 * just to sort search results. Used as a ranking bonus for nearby stops.
 */
export function useKnownPosition(): { lat: number; lon: number } | undefined {
  const [position, setPosition] = useState<{ lat: number; lon: number }>()
  useEffect(() => {
    let cancelled = false
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((status) => {
        if (status.state !== 'granted' || cancelled) return
        navigator.geolocation.getCurrentPosition(
          (p) => !cancelled && setPosition({ lat: p.coords.latitude, lon: p.coords.longitude }),
          () => {},
          { maximumAge: 30 * 60_000, timeout: 5000, enableHighAccuracy: false },
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return position
}
