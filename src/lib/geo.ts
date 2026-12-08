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

/** Douglas–Peucker simplification (iterative). Tolerance in degrees; 1e-4 ≈ 10 m. */
export function simplify(line: LonLat[], tolerance = 1e-4): LonLat[] {
  if (line.length < 3) return line
  const keep = new Uint8Array(line.length)
  keep[0] = keep[line.length - 1] = 1
  const stack: [number, number][] = [[0, line.length - 1]]
  const sqTol = tolerance * tolerance

  while (stack.length) {
    const [first, last] = stack.pop()!
    let maxDist = 0
    let index = 0
    for (let i = first + 1; i < last; i++) {
      const d = sqSegmentDistance(line[i], line[first], line[last])
      if (d > maxDist) {
        maxDist = d
        index = i
      }
    }
    if (maxDist > sqTol) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  return line.filter((_, i) => keep[i])
}

function sqSegmentDistance(p: LonLat, a: LonLat, b: LonLat): number {
  let [x, y] = a
  let dx = b[0] - x
  let dy = b[1] - y
  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy)
    if (t > 1) [x, y] = b
    else if (t > 0) {
      x += dx * t
      y += dy * t
    }
  }
  dx = p[0] - x
  dy = p[1] - y
  return dx * dx + dy * dy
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
