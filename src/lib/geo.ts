import type { LonLat } from '../types/transit'

const EARTH_RADIUS_KM = 6371.0088
const toRad = (d: number) => (d * Math.PI) / 180

export function haversineKm(a: LonLat, b: LonLat): number {
  const dLat = toRad(b[1] - a[1])
  const dLon = toRad(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

export function lineLengthKm(line: LonLat[]): number {
  let km = 0
  for (let i = 1; i < line.length; i++) km += haversineKm(line[i - 1], line[i])
  return km
}

/** Mean position of points on the sphere (handles the antimeridian). */
export function sphericalCentroid(points: LonLat[]): LonLat {
  let x = 0
  let y = 0
  let z = 0
  for (const [lon, lat] of points) {
    x += Math.cos(toRad(lat)) * Math.cos(toRad(lon))
    y += Math.cos(toRad(lat)) * Math.sin(toRad(lon))
    z += Math.sin(toRad(lat))
  }
  const toDeg = (r: number) => (r * 180) / Math.PI
  return [toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.hypot(x, y)))]
}
