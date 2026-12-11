import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { courseStops } from '../../lib/checkIn'
import { isActiveRide, type ActiveRide } from '../../lib/liveRide'
import { livePosition, rideTrack } from '../../lib/livePosition'
import { reducedMotion } from '../../lib/motion'
import { readTokens } from '../../lib/tokens'
import { useSettings } from '../../settings/context'
import type { LonLat } from '../../types/transit'

const ID = 'live-dot'
/** The timetable moves in minutes; a step every 10 s is smooth enough on a map. */
const TICK_MS = 10_000

const ROUTE = 'live-route'

const collection = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features })

function draw(map: MapLibreMap, at: LonLat | null, route: LonLat[], theme: 'light' | 'dark') {
  const dot = collection(at ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: at } }] : [])
  const line = collection(route.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route } }] : [])
  const source = map.getSource<GeoJSONSource>(ID)
  if (source) {
    source.setData(dot)
    map.getSource<GeoJSONSource>(ROUTE)?.setData(line)
  } else {
    const c = readTokens(['--color-live', '--color-surface'], theme)
    map.addSource(ROUTE, { type: 'geojson', data: line })
    map.addLayer({ id: ROUTE, type: 'line', source: ROUTE, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c['--color-live'], 'line-width': 2.5, 'line-opacity': 0.55 } })
    map.addSource(ID, { type: 'geojson', data: dot })
    map.addLayer({
      id: ID,
      type: 'circle',
      source: ID,
      paint: { 'circle-radius': 6, 'circle-color': c['--color-live'], 'circle-stroke-width': 2.5, 'circle-stroke-color': c['--color-surface'] },
    })
  }
  // Above the trip lines, which are (re)added after a style load.
  const layers = map.getStyle().layers
  if (layers[layers.length - 1]?.id !== ID) {
    map.moveLayer(ROUTE)
    map.moveLayer(ID)
  }
}

/** The ride from boarding to the target (or the end of the line), as the camera should frame it. */
function rideBounds(ride: ActiveRide): [[number, number], [number, number]] {
  const stops = courseStops(ride.course.legs[0]).slice(ride.board, (ride.alight ?? Infinity) + 1)
  const lons = stops.map((s) => s.lon)
  const lats = stops.map((s) => s.lat)
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ]
}

/** While you're checked in: where the vehicle is about now, as a dot in the live color. */
export function LiveDot({ map }: { map: MapLibreMap | null }) {
  const { settings, theme } = useSettings()
  const ride = isActiveRide(settings.activeRide) ? settings.activeRide : null

  // Once per check-in (and per chosen exit), the map turns to the ride, so the dot is in view.
  const framed = useRef<string | null>(null)
  useEffect(() => {
    const key = ride && `${ride.checkedInAt}:${ride.alight ?? ''}`
    if (!map || !ride || framed.current === key) return
    framed.current = key
    map.fitBounds(rideBounds(ride), { padding: 48, maxZoom: 12, duration: reducedMotion() ? 0 : 1500 })
  }, [map, ride])

  const route = useMemo(() => (ride ? rideTrack(ride) : []), [ride])
  useEffect(() => {
    if (!map) return
    const update = () => {
      try {
        draw(map, ride ? livePosition(ride, new Date()) : null, route, theme)
      } catch {
        // The style is (re)loading: the next 'styledata' or tick draws it.
      }
    }
    update()
    const timer = setInterval(update, TICK_MS)
    map.on('styledata', update)
    return () => {
      clearInterval(timer)
      map.off('styledata', update)
    }
  }, [map, ride, route, theme])

  return null
}
