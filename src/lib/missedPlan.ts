import type { Trip } from '../types/transit'

const HOUR = 3_600_000
/** A trip logged at least this long before it left was planned ahead, not checked in. */
const PLANNED_AHEAD_MS = HOUR
/** Only ask about the last week: older plans are history, asking would nag. */
const ASK_WITHIN_MS = 7 * 24 * HOUR

/**
 * The latest trip that was planned ahead, has been over for less than a week and was neither
 * confirmed nor touched since: "Did you take it?". Null when there is nothing to ask.
 */
export function missedPlan(trips: Trip[], now: Date = new Date()): Trip | null {
  const t = now.getTime()
  let latest: Trip | null = null
  for (const trip of trips) {
    if (trip.source === 'demo' || trip.confirmedAt) continue
    const departure = Date.parse(trip.departure)
    const end = Date.parse(trip.arrival ?? trip.departure)
    if (Date.parse(trip.createdAt) > departure - PLANNED_AHEAD_MS) continue
    if (end > t || end < t - ASK_WITHIN_MS) continue
    if (trip.editedAt && Date.parse(trip.editedAt) > departure) continue
    if (!latest || departure > Date.parse(latest.departure)) latest = trip
  }
  return latest
}
