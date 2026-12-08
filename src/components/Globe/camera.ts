import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl'
import { sphericalCentroid } from '../../lib/geo'
import type { LonLat } from '../../types/transit'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Zoom at which the globe's diameter fills the free area between header and sheet,
 * slightly overflowing it (Flighty-style). World circumference at zoom z ≈ 512·2^z px.
 * MapLibre's globe keeps the Mercator scale at the center latitude, which enlarges the globe by
 * 1/cos(lat) — so the zoom is corrected for the latitude the camera will look at.
 */
export function fillZoom(map: MapLibreMap, lat = 0): number {
  const { top = 0, bottom = 0 } = map.getPadding()
  const canvas = map.getContainer()
  const freeHeight = canvas.clientHeight - top - bottom
  const diameter = Math.max(freeHeight * 1.08, canvas.clientWidth * 1.15)
  return Math.log2((diameter * Math.PI) / 512) + Math.log2(Math.cos((lat * Math.PI) / 180))
}

/** Keep the overview centered on inhabited latitudes, not on a pole. */
const OVERVIEW_MAX_LAT = 35

function boundsOf(points: LonLat[]) {
  const bounds = new maplibregl.LngLatBounds(points[0], points[0])
  for (const p of points) bounds.extend(p)
  return bounds
}

/**
 * Start view: all trips visible. Small areas get a fitted close-up; anything that needs a wider
 * view shows the globe filling the screen, centered on the trips. The globe turns into place.
 */
export function introCamera(map: MapLibreMap, points: LonLat[]) {
  let target = { center: [12, 30] as LonLat, zoom: fillZoom(map, 30) }

  if (points.length > 1) {
    const fitted = map.cameraForBounds(boundsOf(points), {
      padding: { top: 40, bottom: 40, left: 80, right: 80 },
      maxZoom: 7,
    })
    const lonSpan = Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]))
    const c = fitted?.center ? maplibregl.LngLat.convert(fitted.center) : null
    if (c && fitted?.zoom != null && fitted.zoom > fillZoom(map, c.lat) && lonSpan < 150) {
      target = { center: [c.lng, c.lat], zoom: fitted.zoom }
    } else {
      const [lon, lat] = sphericalCentroid(points)
      const clampedLat = Math.max(-OVERVIEW_MAX_LAT, Math.min(OVERVIEW_MAX_LAT, lat))
      target = { center: [lon, clampedLat], zoom: fillZoom(map, clampedLat) }
    }
  }

  if (reducedMotion()) {
    map.jumpTo(target)
    return
  }
  // Begin rotated a bit to the east and slowly turn into place.
  const startLat = target.center[1]
  map.jumpTo({ center: [target.center[0] + 70, startLat], zoom: Math.min(target.zoom, fillZoom(map, startLat)) })
  map.easeTo({ ...target, duration: 3200, easing: (t) => 1 - (1 - t) ** 3 })
}

/** Fly so the whole route is visible (map padding already reserves header/sheet space). */
export function flyToTrip(map: MapLibreMap, points: LonLat[]): Promise<void> {
  return new Promise((resolve) => {
    map.once('moveend', () => resolve())
    map.fitBounds(boundsOf(points), {
      // Extra room at the sides for the station labels next to the dots.
      padding: { top: 48, bottom: 48, left: 80, right: 80 },
      // Close enough that even a short cable car ride reads as a line.
      maxZoom: 12,
      duration: reducedMotion() ? 0 : 2200,
      essential: false,
    })
  })
}
