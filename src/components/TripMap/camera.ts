import maplibregl, { type Map as MapLibreMap, type PaddingOptions } from 'maplibre-gl'
import { sphericalCentroid } from '../../lib/geo'
import type { LonLat } from '../../types/transit'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function boundsOf(points: LonLat[]) {
  const bounds = new maplibregl.LngLatBounds(points[0], points[0])
  for (const p of points) bounds.extend(p)
  return bounds
}

/** The whole Earth, turned towards the trips (or Europe without any). */
export function globeView(points: LonLat[]) {
  const [lng, lat] = points.length ? sphericalCentroid(points) : [12, 45]
  return { center: [lng, Math.max(Math.min(lat, 60), -60)] as LonLat, zoom: 0.9 }
}

/** Frame a set of points with room for labels and the UI around the map. */
export function fitPoints(map: MapLibreMap, points: LonLat[], padding: PaddingOptions, opts: { maxZoom: number; animate: boolean }) {
  if (points.length < 2) return
  map.fitBounds(boundsOf(points), {
    padding,
    maxZoom: opts.maxZoom,
    duration: opts.animate && !reducedMotion() ? 2000 : 0,
    essential: false,
  })
}
