import { decodePolyline } from '../../lib/polyline'
import type { LonLat } from '../../types/transit'
import { createClient } from '../http'
import type { RouteShapeProvider } from '../types'

/**
 * Road routing for buses over OpenStreetMap, on the FOSSGIS servers (valhalla1.openstreetmap.de,
 * routing.openstreetmap.de). Usage policy: at most one request per second, no heavy use,
 * attribution plus a "fix the map" link. Transitly asks only when a bus trip is saved without a track.
 */
export const FOSSGIS_ROUTING_URL = 'https://routing.openstreetmap.de/about.html'
const ONE_PER_SECOND = 1100
/** Waypoints per request: start, end and evenly picked stops in between. */
const MAX_POINTS = 20
/** The FOSSGIS Valhalla instance refuses more locations ("Exceeded max locations: 10"). */
export const VALHALLA_MAX_LOCATIONS = 10

/** Start, end and stops spread evenly in between, at most `max` points. */
export function sampleWaypoints(points: LonLat[], max = MAX_POINTS): LonLat[] {
  if (points.length <= max) return points
  const step = (points.length - 1) / (max - 1)
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)])
}

const isBus = (mode: string) => mode === 'bus'

const valhallaGet = createClient({ service: 'Valhalla', minIntervalMs: ONE_PER_SECOND, maxCache: 30 })

export const valhallaBus: RouteShapeProvider = {
  id: 'valhalla-fossgis',
  source: 'road',
  supports: isBus,
  async shape(points, _mode, signal) {
    const request = {
      locations: sampleWaypoints(points, VALHALLA_MAX_LOCATIONS).map(([lon, lat], i, all) => ({ lat, lon, type: i === 0 || i === all.length - 1 ? 'break' : 'through' })),
      costing: 'bus',
      directions_type: 'none',
    }
    const data = await valhallaGet<{ trip?: { legs: { shape: string }[] } }>(
      `https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(JSON.stringify(request))}`,
      signal,
    )
    const line = data.trip?.legs.flatMap((leg) => decodePolyline(leg.shape, 6)) ?? []
    return line.length > 1 ? line : null
  },
}

const osrmGet = createClient({ service: 'OSRM', minIntervalMs: ONE_PER_SECOND, maxCache: 30 })

export const osrmCar: RouteShapeProvider = {
  id: 'osrm-fossgis',
  source: 'road',
  supports: isBus,
  async shape(points, _mode, signal) {
    const coords = sampleWaypoints(points)
      .map(([lon, lat]) => `${lon.toFixed(6)},${lat.toFixed(6)}`)
      .join(';')
    const data = await osrmGet<{ routes?: { geometry: { coordinates: LonLat[] } }[] }>(
      `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=false`,
      signal,
    )
    const line = data.routes?.[0]?.geometry.coordinates ?? []
    return line.length > 1 ? line : null
  },
}

/** Cable cars run straight from station to station: that line is the real one. */
export const straightCableCar: RouteShapeProvider = {
  id: 'straight',
  source: 'stops',
  supports: (mode) => mode === 'cable-car',
  async shape(points) {
    return points.length > 1 ? points : null
  },
}
