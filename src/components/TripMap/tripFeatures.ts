import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import { stationPlace } from '../../lib/format'
import { simplifyLine } from '../../lib/simplify'
import { legPath } from '../../lib/tripGeometry'
import type { LonLat, Station, Trip } from '../../types/transit'

export interface LineProps {
  tripId: number
  dashed: boolean
}

export type PointKind = 'end' | 'stop'

export interface PointProps {
  tripId: number
  kind: PointKind
  /** Stop or station name (detail labels). */
  name: string
  /** City label for the overview, set once per city (empty otherwise). */
  place: string
  /** Index of the leg and of the stop within it (for tapping a stop). */
  leg: number
  stop: number
  /** Longitude, so labels can turn towards the middle of the framed trips (setLabelSides). */
  lon: number
}

/** Tracks drawn together (the overview) lose points within this many metres of their line. */
const OVERVIEW_TOLERANCE_M = 5
/** Simplified tracks by trip, leg, version and length: live queries hand out new objects each time. */
const simplified = new Map<string, LonLat[]>()

function overviewPath(trip: Trip, leg: number, path: LonLat[]): LonLat[] {
  const key = `${trip.id}:${leg}:${trip.editedAt ?? trip.createdAt}:${path.length}`
  let line = simplified.get(key)
  if (!line) {
    line = simplifyLine(path, OVERVIEW_TOLERANCE_M)
    simplified.set(key, line)
  }
  return line
}

/**
 * One line per leg. Unknown track geometry → a dashed arc. Several trips (the overview) are drawn
 * with tracks simplified to 5 m – a seventh of the points, which kept the map's worker busy for a
 * second with hundreds of trips; a single trip (the detail) at full resolution.
 */
export function lineFeatures(trips: Trip[], stations: Map<string, Station>): FeatureCollection<LineString, LineProps> {
  const features: Feature<LineString, LineProps>[] = []
  const overview = trips.length > 1
  for (const trip of trips) {
    if (trip.id == null) continue
    trip.legs.forEach((leg, i) => {
      const route = legPath(leg, stations)
      if (!route) return
      features.push({
        type: 'Feature',
        properties: { tripId: trip.id!, dashed: route.dashed },
        geometry: { type: 'LineString', coordinates: overview && !route.dashed ? overviewPath(trip, i, route.path) : route.path },
      })
    })
  }
  return { type: 'FeatureCollection', features }
}

/**
 * Points of every trip: where it starts, ends and changes ('end'), and the stops in between ('stop').
 * Newest trips first, so the city label goes to a station of a recent trip.
 */
export function pointFeatures(trips: Trip[], stations: Map<string, Station>): FeatureCollection<Point, PointProps> {
  const features: Feature<Point, PointProps>[] = []
  const labeled = new Set<string>()
  const byDate = [...trips].sort((a, b) => b.departure.localeCompare(a.departure))

  const add = (tripId: number, kind: PointKind, name: string, lon: number, lat: number, leg: number, stop: number, city?: string) => {
    let place = ''
    if (kind === 'end' && city && !labeled.has(city)) {
      place = city
      labeled.add(city)
    }
    features.push({ type: 'Feature', properties: { tripId, kind, name, place, leg, stop, lon }, geometry: { type: 'Point', coordinates: [lon, lat] } })
  }

  for (const trip of byDate) {
    if (trip.id == null) continue
    trip.legs.forEach((leg, li) => {
      const from = stations.get(leg.fromId)
      const to = stations.get(leg.toId)
      const stops = leg.stops ?? []
      stops.slice(1, -1).forEach((s, si) => add(trip.id!, 'stop', s.name, s.lon, s.lat, li, si + 1))
      if (from) add(trip.id!, 'end', stops[0]?.name ?? from.name, from.lon, from.lat, li, 0, stationPlace(from))
      if (to && li === trip.legs.length - 1) add(trip.id!, 'end', stops.at(-1)?.name ?? to.name, to.lon, to.lat, li, Math.max(stops.length - 1, 0), stationPlace(to))
    })
  }
  return { type: 'FeatureCollection', features }
}

