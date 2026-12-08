import { lighten, readToken } from '../../lib/tokens'
import { legPath, newestTrip, tripRecency } from '../../lib/tripGeometry'
import type { LonLat, Station, Trip } from '../../types/transit'

/** One line on the globe. Each leg is drawn as three stacked lines: halo, glow and core. */
export interface RoutePath {
  tripId: number
  layer: (typeof LAYERS)[number]['name']
  points: LonLat[]
  color: string
  /** Width in px. */
  stroke: number
  alt: number
  /** Dash length and gap, relative to the line length (0 = solid). */
  dash: number
}

const LAYERS = [
  // Stacked lines, wide and faint to narrow and bright, fake a soft glow; the core is the line itself.
  { name: 'halo', width: 16, alpha: 0.06, alt: 0.0012 },
  { name: 'glow-wide', width: 8, alpha: 0.13, alt: 0.0016 },
  { name: 'glow', width: 3.8, alpha: 0.4, alt: 0.002 },
  { name: 'core', width: 1.6, alpha: 1, alt: 0.0025 },
] as const

function rgba(color: string, alpha: number): string {
  const rgb = color.startsWith('#') ? hexRgb(color) : color.match(/\d+/g)!.slice(0, 3).join(', ')
  return `rgba(${rgb}, ${alpha.toFixed(3)})`
}

function hexRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

/**
 * Lines for all legs. The newest trip is widest and brightest, older trips fade a little.
 * Objects are reused from `cache` (keyed per leg and layer), because globe.gl matches data by
 * identity: a reused object keeps its line, a new one draws itself in.
 */
export function routePaths(trips: Trip[], stations: Map<string, Station>, cache: Map<string, RoutePath>): RoutePath[] {
  const recency = tripRecency(trips)
  const newestId = newestTrip(trips)?.id
  const out: RoutePath[] = []
  const used = new Set<string>()

  for (const trip of trips) {
    if (trip.id == null) continue
    const newest = trip.id === newestId
    const r = recency.get(trip.id) ?? 1
    const width = newest ? 1.3 : 0.7 + 0.3 * r
    const opacity = newest ? 1 : 0.55 + 0.35 * r

    trip.legs.forEach((leg, i) => {
      const route = legPath(leg, stations)
      if (!route) return
      const color = readToken(`--mode-${leg.mode}`)
      for (const layer of LAYERS) {
        const key = `${trip.id}:${i}:${layer.name}:${route.path.length}`
        const isCore = layer.name === 'core'
        const path = cache.get(key) ?? ({ tripId: trip.id, layer: layer.name, points: route.path } as RoutePath)
        Object.assign(path, {
          color: isCore ? lighten(color, newest ? 0.55 : 0.3) : rgba(color, layer.alpha * opacity),
          stroke: layer.width * width,
          alt: layer.alt,
          // Approximate (great-circle) legs get a dashed core: honest about not being the real track.
          dash: isCore && route.dashed ? 0.012 : 0,
        })
        if (isCore && !newest) path.color = rgba(path.color, opacity)
        cache.set(key, path)
        used.add(key)
        out.push(path)
      }
    })
  }
  for (const key of cache.keys()) if (!used.has(key)) cache.delete(key)
  return out
}
