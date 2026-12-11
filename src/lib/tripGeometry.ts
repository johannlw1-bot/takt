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

/** Points per leg that are plenty to frame it: a full rail track has thousands. */
const FRAME_POINTS_PER_LEG = 64

/**
 * A trip's points for framing the camera: each leg's ends and evenly spaced points along it, at most
 * 64 per leg. With hundreds of full-resolution tracks, bounds and centre over every vertex took
 * seconds; the sample frames the same view.
 */
export function framingPoints(trip: Trip, stations: Map<string, Station>): LonLat[] {
  return trip.legs.flatMap((leg) => {
    const path = legPath(leg, stations)?.path ?? []
    if (path.length <= FRAME_POINTS_PER_LEG) return path
    const step = (path.length - 1) / (FRAME_POINTS_PER_LEG - 1)
    return Array.from({ length: FRAME_POINTS_PER_LEG }, (_, i) => path[Math.round(i * step)])
  })
}
