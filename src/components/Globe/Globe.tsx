import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { createGlobeStyle } from './globeStyle'
import './Globe.css'

/** Degrees of longitude per second for the idle start rotation. */
const SPIN_SPEED = 3

export function Globe() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createGlobeStyle(),
      center: [12, 30],
      zoom: 1.4,
      attributionControl: { compact: true },
    })

    // Slow rotation on start; stops for good on the first user interaction.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let last = performance.now()
    const spin = (now: number) => {
      const center = map.getCenter()
      center.lng -= (SPIN_SPEED * (now - last)) / 1000
      last = now
      map.setCenter(center)
      frame = requestAnimationFrame(spin)
    }
    const stopSpin = () => cancelAnimationFrame(frame)

    if (!reduceMotion) {
      map.once('load', () => {
        last = performance.now()
        frame = requestAnimationFrame(spin)
      })
      map.once('mousedown', stopSpin)
      map.once('touchstart', stopSpin)
      map.once('wheel', stopSpin)
    }

    return () => {
      stopSpin()
      map.remove()
    }
  }, [])

  return <div ref={containerRef} className="globe" />
}
