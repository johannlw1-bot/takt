import type { Station, Trip } from '../types/transit'

/**
 * When this person started using Transitly: the first app start. Installations from before the
 * setting existed use their oldest saved trip (by createdAt) if that is earlier than now.
 */
export function initialMemberSince(trips: Pick<Trip, 'createdAt' | 'source'>[], now: Date): string {
  let earliest = now.getTime()
  for (const trip of trips) {
    if (trip.source === 'demo') continue
    const t = Date.parse(trip.createdAt)
    if (Number.isFinite(t) && t < earliest) earliest = t
  }
  return new Date(earliest).toISOString()
}

/** The earlier of two ISO times (empty or invalid values lose). */
export function earlierIso(a: string | undefined, b: string | undefined): string {
  const ta = a ? Date.parse(a) : NaN
  const tb = b ? Date.parse(b) : NaN
  if (!Number.isFinite(ta)) return Number.isFinite(tb) ? b! : ''
  if (!Number.isFinite(tb)) return a!
  return ta <= tb ? a! : b!
}

/** The trip that departed first (demo trips excluded). */
export function firstTrip<T extends Pick<Trip, 'departure' | 'source'>>(trips: T[]): T | undefined {
  let first: T | undefined
  for (const trip of trips) {
    if (trip.source === 'demo') continue
    if (!first || trip.departure < first.departure) first = trip
  }
  return first
}

/** Departure of the first trip and the time zone it started in, for "since …" labels. */
export function firstTripStart(trips: Trip[], stations: Map<string, Station>): { iso: string; tz?: string } | undefined {
  const trip = firstTrip(trips)
  return trip && { iso: trip.departure, tz: stations.get(trip.originId)?.tz }
}
