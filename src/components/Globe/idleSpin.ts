import type { Map as MapLibreMap } from 'maplibre-gl'

/** Degrees of longitude per second for the idle start rotation. */
const SPIN_SPEED = 3

/**
 * Slowly rotate the globe after load. Stops for good on the first user interaction.
 * Returns a function that stops the rotation. No-op with prefers-reduced-motion.
 */
export function startIdleSpin(map: MapLibreMap): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}

  let frame = 0
  let last = 0
  const spin = (now: number) => {
    const center = map.getCenter()
    center.lng -= (SPIN_SPEED * (now - last)) / 1000
    last = now
    map.setCenter(center)
    frame = requestAnimationFrame(spin)
  }
  const stop = () => cancelAnimationFrame(frame)

  map.once('load', () => {
    last = performance.now()
    frame = requestAnimationFrame(spin)
  })
  map.once('mousedown', stop)
  map.once('touchstart', stop)
  map.once('wheel', stop)
  return stop
}
