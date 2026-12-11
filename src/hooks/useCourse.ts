import { useEffect, useState } from 'react'
import { tripCourse, type MotisItinerary } from '../api/transitous'

/** A trip's whole course from Transitous; `failed` when it can't be loaded (offline, error). */
export function useCourse(tripId: string | null) {
  // Keyed by trip, so a new trip never shows the previous one's result.
  const [result, setResult] = useState<{ tripId: string; course: MotisItinerary | null; failed: boolean } | null>(null)
  useEffect(() => {
    if (!tripId) return
    const ctrl = new AbortController()
    tripCourse(tripId, ctrl.signal)
      .then((course) => setResult({ tripId, course: course.legs[0] ? course : null, failed: !course.legs[0] }))
      .catch(() => !ctrl.signal.aborted && setResult({ tripId, course: null, failed: true }))
    return () => ctrl.abort()
  }, [tripId])
  const current = result?.tripId === tripId ? result : null
  return { course: current?.course ?? null, failed: current?.failed ?? false }
}
