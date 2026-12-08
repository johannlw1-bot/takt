import { greatCircle } from './greatCircle'
import type { Leg, LonLat, Station, Trip } from '../types/transit'

/**
 * Leg geometry. When the real track is unknown: a dashed line through the known stops, or a
 * great-circle arc between the two stations.
 */
export function legPath(leg: Leg, stations: Map<string, Station>): { path: LonLat[]; dashed: boolean } | null {
  if (leg.geometry && leg.geometry.length > 1) return { path: leg.geometry, dashed: false }
  if (leg.stops && leg.stops.length > 2) return { path: leg.stops.map((s) => [s.lon, s.lat]), dashed: true }
  const a = stations.get(leg.fromId)
  const b = stations.get(leg.toId)
  return a && b ? { path: greatCircle([a.lon, a.lat], [b.lon, b.lat]), dashed: true } : null
}

/** All coordinates of a trip, in travel order. */
export function tripPoints(trip: Trip, stations: Map<string, Station>): LonLat[] {
  return trip.legs.flatMap((leg) => legPath(leg, stations)?.path ?? [])
}
