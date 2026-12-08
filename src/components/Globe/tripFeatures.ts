import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import { stationPlace } from '../../lib/format'
import { greatCircle } from '../../lib/greatCircle'
import { lighten, readToken } from '../../lib/tokens'
import type { Leg, LonLat, Station, Trip } from '../../types/transit'

export interface LegProps {
  tripId: number
  color: string
  core: string
  recency: number
  dashed: boolean
}

/** Leg geometry, or a great-circle arc between its stations when the real track is unknown. */
export function legPath(leg: Leg, stations: Map<string, Station>): { path: LonLat[]; dashed: boolean } | null {
  if (leg.geometry && leg.geometry.length > 1) return { path: leg.geometry, dashed: false }
  const a = stations.get(leg.fromId)
  const b = stations.get(leg.toId)
  return a && b ? { path: greatCircle([a.lon, a.lat], [b.lon, b.lat]), dashed: true } : null
}

/** All coordinates of a trip, for camera fitting. */
export function tripPoints(trip: Trip, stations: Map<string, Station>): LonLat[] {
  return trip.legs.flatMap((leg) => legPath(leg, stations)?.path ?? [])
}

/** One line feature per leg, colored by the leg's mode. Older trips get a lower recency (thinner). */
export function legFeatures(trips: Trip[], stations: Map<string, Station>): FeatureCollection<LineString, LegProps> {
  const byDate = [...trips].sort((a, b) => a.departure.localeCompare(b.departure))
  const recency = new Map(byDate.map((t, i) => [t.id, byDate.length > 1 ? i / (byDate.length - 1) : 1]))

  const features: Feature<LineString, LegProps>[] = []
  for (const trip of trips) {
    for (const leg of trip.legs) {
      const route = legPath(leg, stations)
      if (!route || trip.id == null) continue
      const color = readToken(`--mode-${leg.mode}`)
      features.push({
        type: 'Feature',
        properties: {
          tripId: trip.id,
          color,
          core: lighten(color, 0.35),
          recency: recency.get(trip.id) ?? 1,
          dashed: route.dashed,
        },
        geometry: { type: 'LineString', coordinates: route.path },
      })
    }
  }
  return { type: 'FeatureCollection', features }
}

/**
 * Station dots (sized by visit count) with a label: the city name, once per city,
 * so every city that appears in a trip is labeled.
 */
export function stationFeatures(trips: Trip[], stations: Map<string, Station>): FeatureCollection<Point> {
  const visits = new Map<string, number>()
  for (const trip of trips) {
    const ids = new Set(trip.legs.flatMap((l) => [l.fromId, l.toId]))
    for (const id of ids) visits.set(id, (visits.get(id) ?? 0) + 1)
  }

  const labeledCities = new Set<string>()
  const features: Feature<Point>[] = []
  for (const [id, count] of [...visits].sort((a, b) => b[1] - a[1])) {
    const s = stations.get(id)
    if (!s) continue
    const label = stationPlace(s)
    const showLabel = !labeledCities.has(label)
    labeledCities.add(label)
    features.push({
      type: 'Feature',
      properties: { visits: count, label: showLabel ? label : '' },
      geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
    })
  }
  return { type: 'FeatureCollection', features }
}

/** The first `fraction` (0…1) of a line, measured along its vertices' cumulative length. */
export function sliceLine(path: LonLat[], fraction: number): LonLat[] {
  if (fraction >= 1) return path
  const seg: number[] = [0]
  for (let i = 1; i < path.length; i++) {
    seg.push(seg[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  }
  const target = seg[seg.length - 1] * fraction
  const out: LonLat[] = [path[0]]
  for (let i = 1; i < path.length; i++) {
    if (seg[i] <= target) {
      out.push(path[i])
      continue
    }
    const t = (target - seg[i - 1]) / (seg[i] - seg[i - 1] || 1)
    out.push([path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t])
    break
  }
  return out.length > 1 ? out : [path[0], path[0]]
}
