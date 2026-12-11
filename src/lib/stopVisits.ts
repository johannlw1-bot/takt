import type { Stop, Trip } from '../types/transit'
import { realTrips } from './stats'

export interface StopVisits {
  /** Trips that touched this stop: got on, off, changed or rode through. */
  count: number
  /** Departure of the earliest of them (ISO). */
  first: string
  /** Departure of the latest of them (ISO). */
  last: string
}

/** Whether a trip passes the stop: by id, or by name (ids of one station differ between sources). */
function touches(trip: Trip, stop: Pick<Stop, 'id' | 'name'>): boolean {
  if (trip.originId === stop.id || trip.destinationId === stop.id) return true
  return trip.legs.some(
    (leg) => leg.fromId === stop.id || leg.toId === stop.id || leg.stops?.some((s) => s.id === stop.id || s.name === stop.name),
  )
}

/** How often the person has been at a stop, and when first and last. Null if never (demo trips don't count). */
export function stopVisits(trips: Trip[], stop: Pick<Stop, 'id' | 'name'>): StopVisits | null {
  const hits = realTrips(trips)
    .filter((trip) => touches(trip, stop))
    .map((trip) => trip.departure)
    .sort()
  if (hits.length === 0) return null
  return { count: hits.length, first: hits[0], last: hits[hits.length - 1] }
}
