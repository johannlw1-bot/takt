import { haversineKm, sphericalCentroid } from '../../lib/geo'
import type { LonLat } from '../../types/transit'

export interface Viewport {
  width: number
  height: number
  /** px covered by UI at the top (header) and bottom (collapsed sheet). */
  top: number
  bottom: number
}

/** Default vertical field of view of globe.gl's camera, in degrees. */
const FOV = 50

/**
 * Camera altitude (in globe radii above the surface) at which the globe fills the free area
 * between header and sheet, overflowing the screen sides slightly (Flighty-style).
 */
export function fillAltitude({ width, height, top, bottom }: Viewport): number {
  const diameter = Math.min((height - top - bottom) * 1.02, width * 1.18)
  const focal = height / 2 / Math.tan((FOV * Math.PI) / 360)
  const angle = Math.atan(diameter / 2 / focal)
  return 1 / Math.sin(angle) - 1
}

/** Vertical shift (px) that centers the globe in the free area instead of the whole screen. */
export function globeOffsetY({ top, bottom }: Viewport): number {
  return (top - bottom) / 2
}

/** Keep the view on inhabited latitudes, never on a pole. */
const MAX_LAT = 35

/** Where to look: the middle of the given points (default: Europe/Africa). */
export function lookAt(points: LonLat[]): { lat: number; lng: number } {
  if (!points.length) return { lat: 30, lng: 12 }
  const [lng, lat] = sphericalCentroid(points)
  return { lat: Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)), lng }
}

const EARTH_RADIUS_KM = 6371

/** A view of one trip: centered on it, close enough to see its shape, never closer than a region. */
export function tripView(points: LonLat[], viewport: Viewport) {
  const center = lookAt(points)
  const [lng, lat] = sphericalCentroid(points)
  const reach = points.reduce((max, p) => Math.max(max, haversineKm([lng, lat], p)), 0) / EARTH_RADIUS_KM
  const altitude = Math.min(fillAltitude(viewport), Math.max(0.25, reach * 4))
  return { ...center, lat: altitude < 1 ? lat : center.lat, altitude }
}
