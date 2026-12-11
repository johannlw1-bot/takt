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

/**
 * How far off a departure is, as a unit and amount for Intl.RelativeTimeFormat: minutes under an
 * hour, hours under a day, otherwise calendar days ("tomorrow", "in 3 days").
 */
export function untilDeparture(departure: string, now: Date): { value: number; unit: 'minute' | 'hour' | 'day' } {
  const minutes = Math.max(1, Math.round((Date.parse(departure) - now.getTime()) / 60_000))
  if (minutes < 60) return { value: minutes, unit: 'minute' }
  if (minutes < 24 * 60) return { value: Math.round(minutes / 60), unit: 'hour' }
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return { value: Math.round((day(new Date(departure)) - day(now)) / 86_400_000), unit: 'day' }
}
