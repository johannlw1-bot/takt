import type { LonLat } from '../types/transit'
import { haversineKm } from './geo'

/** A track prepared for replay: cumulative kilometers at every point. */
export interface ReplayTrack {
  points: LonLat[]
  cumKm: number[]
  totalKm: number
}

export function prepareTrack(points: LonLat[]): ReplayTrack {
  const cumKm = [0]
  for (let i = 1; i < points.length; i++) cumKm.push(cumKm[i - 1] + haversineKm(points[i - 1], points[i]))
  return { points, cumKm, totalKm: cumKm[cumKm.length - 1] ?? 0 }
}

/**
 * Where the dot is after `fraction` (0–1) of the distance, and the line drawn so far (all points
 * passed, plus the dot). Binary search, so long tracks stay smooth.
 */
export function replayAt(track: ReplayTrack, fraction: number): { dot: LonLat; drawn: LonLat[]; km: number } {
  const { points, cumKm, totalKm } = track
  if (points.length === 0) throw new Error('empty track')
  const km = Math.min(Math.max(fraction, 0), 1) * totalKm
  let lo = 0
  let hi = points.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (cumKm[mid] <= km) lo = mid
    else hi = mid - 1
  }
  const a = points[lo]
  const b = points[Math.min(lo + 1, points.length - 1)]
  const span = (cumKm[lo + 1] ?? cumKm[lo]) - cumKm[lo]
  const t = span > 0 ? (km - cumKm[lo]) / span : 0
  const dot: LonLat = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  return { dot, drawn: [...points.slice(0, lo + 1), dot], km }
}

/** Slow start, slow end: like a train pulling out and braking. */
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
