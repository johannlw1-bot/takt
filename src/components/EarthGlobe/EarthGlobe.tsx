import { useEffect, useMemo, useRef, useState } from 'react'
import { readToken } from '../../lib/tokens'
import { newestTrip, tripPoints } from '../../lib/tripGeometry'
import type { GlobeLighting } from '../../settings/settings'
import type { Station, Trip } from '../../types/transit'
import { createWorld, reducedMotion, type World } from './createWorld'
import { fillAltitude, globeOffsetY, lookAt, tripView, type Viewport } from './globeCamera'
import { layoutLabels, stationMarkers, type Marker } from './markers'
import { onTap, pickRoute } from './pickRoute'
import { routePaths, type RoutePath } from './routeData'
import { useRenderPause } from './useRenderPause'
import './EarthGlobe.css'

export interface GlobeFocus {
  tripId: number
  /** Changes on every request, so the same trip can be focused again. */
  nonce: number
}

interface EarthGlobeProps {
  /** null while trips are still loading. */
  trips: Trip[] | null
  stations: Station[]
  /** false while another view covers the globe: rendering pauses. */
  active: boolean
  lighting: GlobeLighting
  focus: GlobeFocus | null
  onSelectTrip: (tripId: number) => void
  topInset: number
  bottomInset: number
}

/** Overview: a realistic Earth (day/night by the real sun) with all trips as glowing routes. */
export function EarthGlobe({ trips, stations, active, lighting, focus, onSelectTrip, topInset, bottomInset }: EarthGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<World | null>(null)
  const viewport = useRef<Viewport>({ width: 0, height: 0, top: topInset, bottom: bottomInset })
  const onSelect = useRef(onSelectTrip)
  useEffect(() => {
    onSelect.current = onSelectTrip
  }, [onSelectTrip])
  const [ready, setReady] = useState(false)
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])
  const pathCache = useRef(new Map<string, RoutePath>())
  const markerCache = useRef(new Map<string, Marker>())
  const relayoutLabels = useRef(() => {})

  // Create the scene once.
  useEffect(() => {
    const el = containerRef.current!
    const w = createWorld(el)
    worldRef.current = w
    const offTap = onTap(el, (x, y) => {
      const core = (w.world.pathsData() as RoutePath[]).filter((p) => p.layer === 'core')
      const tripId = pickRoute(w.world, core, x, y)
      if (tripId != null) onSelect.current(tripId)
    })
    // Labels that would overlap are hidden; re-checked (throttled) whenever the camera moves.
    let labelTimer = 0
    const onChange = () => {
      if (labelTimer) return
      labelTimer = window.setTimeout(() => {
        labelTimer = 0
        const markers = w.world.htmlElementsData() as Marker[]
        layoutLabels(markers, (m) => w.world.getScreenCoords(m.lat, m.lng, 0.003))
      }, 120)
    }
    relayoutLabels.current = onChange
    w.controls.addEventListener('change', onChange)

    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      viewport.current = { ...viewport.current, width, height }
      w.world.width(width).height(height).globeOffset([0, globeOffsetY(viewport.current)])
      onChange()
    })
    resize.observe(el)

    // Day and night follow the real sun; a minute is fine-grained enough.
    const sunTimer = window.setInterval(() => w.earth.setTime(new Date()), 60_000)
    void w.earth.ready.then(() => setReady(true)).catch(() => setReady(true))
    if (import.meta.env.DEV) (window as unknown as { __taktGlobe?: World }).__taktGlobe = w

    return () => {
      offTap()
      resize.disconnect()
      window.clearInterval(sunTimer)
      window.clearTimeout(labelTimer)
      w.light.dispose()
      w.world._destructor()
      worldRef.current = null
    }
  }, [])

  useRenderPause(worldRef, active)

  useEffect(() => worldRef.current?.earth.setAlwaysDay(lighting === 'day'), [lighting])

  // Routes, stations and the light on the newest trip.
  useEffect(() => {
    const w = worldRef.current
    if (!w || !trips) return
    w.setRoutes(routePaths(trips, stationsById, pathCache.current))
    w.world.htmlElementsData(stationMarkers(trips, stationsById, markerCache.current))
    const newest = newestTrip(trips)
    w.light.setPath(
      newest && !reducedMotion() ? tripPoints(newest, stationsById) : null,
      readToken(`--mode-${newest?.mode ?? 'regional'}`),
    )
    relayoutLabels.current()
  }, [trips, stationsById])

  // First view: centered on all trips, filling the free area, zooming gently into place.
  const framed = useRef(false)
  useEffect(() => {
    const w = worldRef.current
    if (!w || !trips || framed.current || !viewport.current.height) return
    framed.current = true
    const target = { ...lookAt(trips.flatMap((t) => tripPoints(t, stationsById))), altitude: fillAltitude(viewport.current) }
    if (reducedMotion()) return void w.world.pointOfView(target, 0)
    w.world.pointOfView({ ...target, lng: target.lng + 25, altitude: target.altitude * 1.35 }, 0)
    w.world.pointOfView(target, 2400)
  }, [trips, stationsById, ready])

  // Turn to a trip (e.g. right after it was added) as soon as its data has arrived.
  const handledFocus = useRef<number | null>(null)
  useEffect(() => {
    const w = worldRef.current
    const trip = trips?.find((t) => t.id === focus?.tripId)
    if (!w || !trip || !focus || handledFocus.current === focus.nonce) return
    handledFocus.current = focus.nonce
    w.controls.autoRotate = false
    w.world.pointOfView(tripView(tripPoints(trip, stationsById), viewport.current), reducedMotion() ? 0 : 1800)
  }, [focus, trips, stationsById])

  const classes = ['earth-globe', ready && 'earth-globe--ready', !active && 'earth-globe--covered']
  return <div ref={containerRef} className={classes.filter(Boolean).join(' ')} />
}
