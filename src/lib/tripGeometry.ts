import { stationPlace } from './format'
import { greatCircle } from './greatCircle'
import type { Leg, LonLat, Station, Trip } from '../types/transit'

/** Leg geometry, or a great-circle arc between its stations when the real track is unknown. */
export function legPath(leg: Leg, stations: Map<string, Station>): { path: LonLat[]; dashed: boolean } | null {
  if (leg.geometry && leg.geometry.length > 1) return { path: leg.geometry, dashed: false }
  const a = stations.get(leg.fromId)
  const b = stations.get(leg.toId)
  return a && b ? { path: greatCircle([a.lon, a.lat], [b.lon, b.lat]), dashed: true } : null
}

/** All coordinates of a trip, in travel order. */
export function tripPoints(trip: Trip, stations: Map<string, Station>): LonLat[] {
  return trip.legs.flatMap((leg) => legPath(leg, stations)?.path ?? [])
}

/** Trip ids mapped to 0 (oldest departure) … 1 (newest). */
export function tripRecency(trips: Trip[]): Map<number | undefined, number> {
  const byDate = [...trips].sort((a, b) => a.departure.localeCompare(b.departure))
  return new Map(byDate.map((t, i) => [t.id, byDate.length > 1 ? i / (byDate.length - 1) : 1]))
}

/** The trip with the latest departure. */
export function newestTrip(trips: Trip[]): Trip | undefined {
  return trips.reduce<Trip | undefined>((a, b) => (!a || b.departure > a.departure ? b : a), undefined)
}

export interface VisitedStation {
  station: Station
  visits: number
  /** City label, set only on the most visited station of each city (empty otherwise). */
  label: string
}

/** Every station used by a trip, most visited first, with one label per city. */
export function visitedStations(trips: Trip[], stations: Map<string, Station>): VisitedStation[] {
  const visits = new Map<string, number>()
  for (const trip of trips) {
    const ids = new Set(trip.legs.flatMap((l) => [l.fromId, l.toId]))
    for (const id of ids) visits.set(id, (visits.get(id) ?? 0) + 1)
  }

  const labeledCities = new Set<string>()
  const out: VisitedStation[] = []
  for (const [id, count] of [...visits].sort((a, b) => b[1] - a[1])) {
    const station = stations.get(id)
    if (!station) continue
    const place = stationPlace(station)
    out.push({ station, visits: count, label: labeledCities.has(place) ? '' : place })
    labeledCities.add(place)
  }
  return out
}
