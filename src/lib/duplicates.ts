import type { Station, Trip } from '../types/transit'
import { haversineKm } from './geo'

/** Same trip: departures this close… */
const SAME_MINUTES = 5
/** …and both ends the same station, or this close (the same stop from another source). */
const SAME_PLACE_KM = 0.5

const samePlace = (a: string, b: string, stations: Map<string, Station>) => {
  if (a === b) return true
  const sa = stations.get(a)
  const sb = stations.get(b)
  return !!sa && !!sb && haversineKm([sa.lon, sa.lat], [sb.lon, sb.lat]) <= SAME_PLACE_KM
}

/** A saved trip that is very likely the same as `trip` (demo trips aside), or undefined. */
export function findDuplicate(trip: Trip, saved: Trip[], stations: Map<string, Station>): Trip | undefined {
  const at = Date.parse(trip.departure)
  return saved.find(
    (other) =>
      other.source !== 'demo' &&
      Math.abs(Date.parse(other.departure) - at) <= SAME_MINUTES * 60_000 &&
      samePlace(other.originId, trip.originId, stations) &&
      samePlace(other.destinationId, trip.destinationId, stations),
  )
}
