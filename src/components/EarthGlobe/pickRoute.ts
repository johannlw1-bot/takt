import type { GlobeInstance } from 'globe.gl'
import type { RoutePath } from './routeData'

/** How far (px) from a route a tap still selects it: finger-sized. */
const HIT_RADIUS = 24
/** Enough samples per line for an accurate distance without projecting thousands of points. */
const MAX_SAMPLES = 120

/**
 * The trip whose route is closest to a tap at (x, y), in screen space, or null.
 * Points on the far side of the globe are ignored.
 */
export function pickRoute(world: GlobeInstance, paths: RoutePath[], x: number, y: number): number | null {
  const cam = world.camera().position
  let best: { tripId: number; d: number } | null = null

  for (const path of paths) {
    const step = Math.max(1, Math.floor(path.points.length / MAX_SAMPLES))
    let prev: { x: number; y: number } | null = null
    for (let i = 0; i < path.points.length; i += step) {
      const [lng, lat] = path.points[i]
      const p = world.getCoords(lat, lng, path.alt)
      // Visible only if the surface at that point faces the camera.
      const facing = p.x * (cam.x - p.x) + p.y * (cam.y - p.y) + p.z * (cam.z - p.z) > 0
      const s = facing ? world.getScreenCoords(lat, lng, path.alt) : null
      if (s && prev) {
        const d = segmentDistance(x, y, prev, s)
        if (d < HIT_RADIUS && (!best || d < best.d)) best = { tripId: path.tripId, d }
      } else if (s && !best && Math.hypot(s.x - x, s.y - y) < HIT_RADIUS) {
        best = { tripId: path.tripId, d: Math.hypot(s.x - x, s.y - y) }
      }
      prev = s
    }
  }
  return best?.tripId ?? null
}

function segmentDistance(x: number, y: number, a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy))) : 0
  return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy))
}

/** Call `onTap` for short, still touches/clicks (not drags or pinches) on `el`. */
export function onTap(el: HTMLElement, handler: (x: number, y: number) => void): () => void {
  let start: { x: number; y: number; t: number; id: number } | null = null
  const down = (e: PointerEvent) => {
    start = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId } : null
  }
  const up = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return
    const still = Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10 && e.timeStamp - start.t < 600
    start = null
    if (!still) return
    const rect = el.getBoundingClientRect()
    handler(e.clientX - rect.left, e.clientY - rect.top)
  }
  el.addEventListener('pointerdown', down)
  el.addEventListener('pointerup', up)
  return () => {
    el.removeEventListener('pointerdown', down)
    el.removeEventListener('pointerup', up)
  }
}
