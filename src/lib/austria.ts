import statesGeoJson from '../data/austria-states.geojson?raw'
import type { LonLat } from '../types/transit'

/** A ring list: the outer ring first, holes after it. */
type Polygon = LonLat[][]

export interface AustrianState {
  name: string
  polygons: Polygon[]
  /** [minLon, minLat, maxLon, maxLat] */
  bbox: [number, number, number, number]
}

interface Feature {
  properties: { name: string }
  geometry: { type: 'Polygon'; coordinates: Polygon } | { type: 'MultiPolygon'; coordinates: Polygon[] }
}

/** The nine Austrian states (Natural Earth, public domain), bundled so this works offline. */
export const AUSTRIAN_STATES: AustrianState[] = (JSON.parse(statesGeoJson).features as Feature[]).map((f) => {
  const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  const points = polygons.flatMap((p) => p[0])
  const lons = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  return {
    name: f.properties.name,
    polygons,
    bbox: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)],
  }
})

/** Ray casting: is the point inside the ring? */
function inRing([x, y]: LonLat, ring: LonLat[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function inPolygon(point: LonLat, [outer, ...holes]: Polygon): boolean {
  return inRing(point, outer) && !holes.some((hole) => inRing(point, hole))
}

/** Name of the Austrian state the point lies in, or null (outside Austria). */
export function austrianStateAt(lon: number, lat: number): string | null {
  for (const state of AUSTRIAN_STATES) {
    const [w, s, e, n] = state.bbox
    if (lon < w || lon > e || lat < s || lat > n) continue
    if (state.polygons.some((p) => inPolygon([lon, lat], p))) return state.name
  }
  return null
}
