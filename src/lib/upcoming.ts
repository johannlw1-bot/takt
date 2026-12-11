import type { Trip } from '../types/transit'

/** Trips still to come, soonest first (for "Coming up"); demo trips are no plans. */
export function upcomingTrips(trips: Trip[], now: Date, limit = 3): Trip[] {
  const t = now.getTime()
  return trips
    .filter((trip) => trip.source !== 'demo' && Date.parse(trip.departure) > t)
    .sort((a, b) => a.departure.localeCompare(b.departure))
    .slice(0, limit)
}

/** Has the trip left yet? */
export const hasLeft = (trip: Trip, now: Date) => Date.parse(trip.departure) <= now.getTime()
