import type { Trip } from '../types/transit'

/** How far yesterday's departure may be from the time of day now. */
const WINDOW_MIN = 90

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
const minuteOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes()

/**
 * Yesterday's trip from around this time of day (±90 min, device time), nearest first – unless the
 * same route is already logged today. For "Like yesterday" on the start screen; null otherwise.
 */
export function likeYesterday(trips: Trip[], now: Date): Trip | null {
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const today = dayKey(now)
  const route = (t: Trip) => `${t.originId}>${t.destinationId}`
  const doneToday = new Set(trips.filter((t) => dayKey(new Date(t.departure)) === today).map(route))
  let best: Trip | null = null
  let bestGap = Infinity
  for (const trip of trips) {
    if (trip.source === 'demo') continue
    const dep = new Date(trip.departure)
    if (dayKey(dep) !== dayKey(yesterday) || doneToday.has(route(trip))) continue
    const gap = Math.abs(minuteOfDay(dep) - minuteOfDay(now))
    if (gap <= WINDOW_MIN && gap < bestGap) {
      best = trip
      bestGap = gap
    }
  }
  return best
}
