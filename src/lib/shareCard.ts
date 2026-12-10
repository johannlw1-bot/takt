import type { LonLat } from '../types/transit'

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Web Mercator y (unitless), so the shape matches the map. */
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * Math.PI) / 360))
const rad = (lon: number) => (lon * Math.PI) / 180

/**
 * Fit a track into a box (Mercator, keeping its proportions, centered) and return pixel
 * coordinates. A single point (or a tiny track) lands in the middle.
 */
export function fitTrack(points: LonLat[], box: Box): [number, number][] {
  if (points.length === 0) return []
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  const projected = points.map(([lon, lat]) => {
    const x = rad(lon)
    const y = mercY(lat)
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    return [x, y] as const
  })
  const spanX = maxX - minX
  const spanY = maxY - minY
  const scale = Math.min(spanX > 0 ? box.width / spanX : Infinity, spanY > 0 ? box.height / spanY : Infinity)
  const s = Number.isFinite(scale) ? scale : 0
  const offX = box.x + (box.width - spanX * s) / 2
  const offY = box.y + (box.height - spanY * s) / 2
  // Screen y grows downwards, Mercator y upwards.
  return projected.map(([x, y]) => [offX + (x - minX) * s, offY + (maxY - y) * s])
}

/** Keep at most `max` points (evenly spaced, first and last always kept): enough for a picture. */
export function thin<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points
  const step = (points.length - 1) / (max - 1)
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)])
}

/** The share image's file name: "transitly-villach-wien-2026-12-15.png". */
export function shareFileName(from: string, to: string, isoDate: string): string {
  const slug = (s: string) =>
    s
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  return `transitly-${[slug(from), slug(to)].filter(Boolean).join('-')}-${isoDate.slice(0, 10)}.png`
}

/** Fit several tracks into one box with one shared projection (e.g. all trips of a year). */
export function fitTracks(tracks: LonLat[][], box: Box): [number, number][][] {
  const all = fitTrack(tracks.flat(), box)
  const out: [number, number][][] = []
  let i = 0
  for (const track of tracks) {
    out.push(all.slice(i, i + track.length))
    i += track.length
  }
  return out
}
