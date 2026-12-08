import maplibregl, { type FitBoundsOptions, type Map as MapLibreMap } from 'maplibre-gl'
import type { LonLat } from '../../types/transit'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function boundsOf(points: LonLat[]) {
  const bounds = new maplibregl.LngLatBounds(points[0], points[0])
  for (const p of points) bounds.extend(p)
  return bounds
}

/** Framing for a route (map padding already reserves header/sheet space). */
export const ROUTE_FIT: FitBoundsOptions = {
  // Extra room at the sides for the station labels next to the dots.
  padding: { top: 48, bottom: 48, left: 72, right: 72 },
  // Close enough that even a short cable car ride reads as a line.
  maxZoom: 13,
}

/** Fly so the whole route is visible. */
export function flyToTrip(map: MapLibreMap, points: LonLat[]) {
  map.fitBounds(boundsOf(points), { ...ROUTE_FIT, duration: reducedMotion() ? 0 : 1600, essential: false })
}
