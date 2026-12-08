import { useEffect, useMemo, useRef, useState } from 'react'
import type { GlobeLighting } from '../../settings/settings'
import { tripPoints } from '../../lib/tripGeometry'
import type { Station, Trip } from '../../types/transit'
import { createWorld, reducedMotion, type World } from '../EarthGlobe/createWorld'
import { fillAltitude, tripView } from '../EarthGlobe/globeCamera'
import { routePaths, type RoutePath } from '../EarthGlobe/routeData'
import { useRenderPause } from '../EarthGlobe/useRenderPause'
import { GlobeAttribution } from '../GlobeAttribution/GlobeAttribution'
import './PassportGlobe.css'

interface PassportGlobeProps {
  trips: Trip[]
  stations: Map<string, Station>
  /** false while the passport is hidden: rendering pauses. */
  active: boolean
  lighting: GlobeLighting
}

/** A small, non-interactive globe with every route of the chosen period, turning slowly. */
export function PassportGlobe({ trips, stations, active, lighting }: PassportGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<World | null>(null)
  const pathCache = useRef(new Map<string, RoutePath>())
  const [ready, setReady] = useState(false)
  const points = useMemo(() => trips.flatMap((t) => tripPoints(t, stations)), [trips, stations])

  useEffect(() => {
    const el = containerRef.current!
    const w = createWorld(el)
    worldRef.current = w
    // A picture, not a control: the page keeps scrolling when a finger lands on it.
    w.controls.enabled = false
    w.controls.autoRotateSpeed = 0.25
    w.light.setPath(null, '')
    const resize = new ResizeObserver(([entry]) => w.world.width(entry.contentRect.width).height(entry.contentRect.height))
    resize.observe(el)
    void w.earth.ready.then(() => setReady(true)).catch(() => setReady(true))
    return () => {
      resize.disconnect()
      w.light.dispose()
      w.world._destructor()
      worldRef.current = null
    }
  }, [])

  useRenderPause(worldRef, active)

  useEffect(() => worldRef.current?.earth.setAlwaysDay(lighting === 'day'), [lighting])

  // Routes of the period, framed so all of them are in view.
  useEffect(() => {
    const w = worldRef.current
    const el = containerRef.current
    if (!w || !el) return
    w.setRoutes(routePaths(trips, stations, pathCache.current))
    const viewport = { width: el.clientWidth, height: el.clientHeight, top: 0, bottom: 0 }
    // Close enough to tell the routes apart, far enough to still see the curve of the Earth.
    const view = tripView(points, viewport)
    const altitude = Math.min(fillAltitude(viewport), Math.max(view.altitude * 1.8, 0.6))
    w.world.pointOfView({ ...view, altitude }, reducedMotion() ? 0 : 1200)
  }, [trips, stations, points])

  return (
    <div className="passport-globe">
      <div ref={containerRef} className={`passport-globe__canvas${ready ? ' passport-globe__canvas--ready' : ''}`} />
      <GlobeAttribution bottom={0} />
    </div>
  )
}
