import type { LonLat } from '../types/transit'

/** Metres per degree of latitude. */
const M_PER_DEG = 111_320

/**
 * Douglas–Peucker: drop the points that lie within `toleranceM` metres of the line through their
 * neighbours. Longitudes are scaled by cos(latitude), so the tolerance is the same in every
 * direction. Ends are always kept. For drawing only: stored tracks stay at full resolution.
 */
export function simplifyLine(points: LonLat[], toleranceM: number): LonLat[] {
  if (points.length < 3) return points
  const scale = Math.cos((points[0][1] * Math.PI) / 180)
  const tol = toleranceM / M_PER_DEG
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()!
    const ax = points[a][0] * scale
    const ay = points[a][1]
    const dx = points[b][0] * scale - ax
    const dy = points[b][1] - ay
    const len = Math.hypot(dx, dy) || Number.EPSILON
    let worst = -1
    let index = -1
    for (let i = a + 1; i < b; i++) {
      const dist = Math.abs(dy * (points[i][0] * scale - ax) - dx * (points[i][1] - ay)) / len
      if (dist > worst) {
        worst = dist
        index = i
      }
    }
    if (worst > tol) {
      keep[index] = 1
      stack.push([a, index], [index, b])
    }
  }
  return points.filter((_, i) => keep[i])
}
