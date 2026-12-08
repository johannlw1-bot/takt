import { greatCircle } from './greatCircle'
import type { Leg, LonLat, Station, Trip } from '../types/transit'

/**
 * The line a leg is drawn along, in order of preference:
 * 1. the real track (Transitous legGeometry, stored in full resolution),
 * 2. stop by stop through every known stop (solid: it follows the actual stops),
 * 3. only when nothing else is known: a dashed great-circle arc from start to end.
 */
export function legPath(leg: Leg, stations: Map<string, Station>): { path: LonLat[]; dashed: boolean } | null {
  if (leg.geometry && leg.geometry.length > 1) return { path: leg.geometry, dashed: false }
  if (leg.stops && leg.stops.length > 2) return { path: leg.stops.map((s) => [s.lon, s.lat]), dashed: false }
  const a = stations.get(leg.fromId)
  const b = stations.get(leg.toId)
  return a && b ? { path: greatCircle([a.lon, a.lat], [b.lon, b.lat]), dashed: true } : null
}

/** All coordinates of a trip, in travel order. */
export function tripPoints(trip: Trip, stations: Map<string, Station>): LonLat[] {
  return trip.legs.flatMap((leg) => legPath(leg, stations)?.path ?? [])
}
