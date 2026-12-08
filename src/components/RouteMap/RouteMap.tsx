import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useI18n } from '../../i18n/context'
import { tripPoints } from '../../lib/tripGeometry'
import type { Station, Trip } from '../../types/transit'
import { boundsOf, flyToTrip, ROUTE_FIT } from './camera'
import { createMapStyle, LABEL_LAYERS, labelText } from './mapStyle'
import { addTripLayers, setTripData } from './tripLayers'
import { highlightTrip } from './tripVisibility'
import './RouteMap.css'

interface RouteMapProps {
  trips: Trip[]
  stations: Station[]
  /** The trip the map is zoomed to; the others stay visible but dimmed. */
  tripId: number
  /** Space in px covered by UI at the top (header) and bottom (collapsed sheet). */
  topInset: number
  bottomInset: number
}

/** Flat, zoomed-in MapLibre map of one trip (detail view). */
export function RouteMap({ trips, stations, tripId, topInset, bottomInset }: RouteMapProps) {
  const { locale } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [loaded, setLoaded] = useState(false)
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])
  const trip = trips.find((t) => t.id === tripId)
  const points = useMemo(() => (trip ? tripPoints(trip, stationsById) : []), [trip, stationsById])

  // Create the map once, already framed on the route.
  useEffect(() => {
    if (!containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createMapStyle(locale),
      attributionControl: false,
    })
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    map.setPadding({ top: topInset, bottom: bottomInset, left: 0, right: 0 })
    if (points.length > 1) map.fitBounds(boundsOf(points), { ...ROUTE_FIT, duration: 0 })
    // Tile requests fail while offline — expected, so don't flood the console. Log everything else.
    map.on('error', (e) => {
      if (navigator.onLine) console.warn('Map error', e.error)
    })
    mapRef.current = map
    if (import.meta.env.DEV) (window as unknown as { __taktMap?: MapLibreMap }).__taktMap = map
    // Offline-first: add our layers as soon as the style is parsed, not after the tiles ('load').
    map.once('style.load', () => setLoaded(true))
    return () => {
      map.remove()
      mapRef.current = null
      setLoaded(false)
    }
    // Locale, insets and later trips are applied without recreating the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Routes and stations.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded) return
    if (map.getSource('trips')) setTripData(map, trips, stationsById)
    else addTripLayers(map, trips, stationsById)
  }, [loaded, trips, stationsById])

  // Label language follows the UI language.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded) return
    for (const id of LABEL_LAYERS) map.setLayoutProperty(id, 'text-field', labelText(locale))
  }, [loaded, locale])

  // Highlight the trip; fly there when another trip is picked while the map is open.
  const firstFrame = useRef(true)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded || !map.getLayer('trip-core')) return
    highlightTrip(map, tripId)
    if (firstFrame.current) firstFrame.current = false
    else if (points.length > 1) flyToTrip(map, points)
    // Only a different trip moves the camera, not data updates of the same one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, tripId])

  // The attribution sits just above the collapsed sheet, so it stays visible.
  return <div ref={containerRef} className="route-map" style={{ '--route-map-bottom': `${bottomInset}px` } as React.CSSProperties} />
}
