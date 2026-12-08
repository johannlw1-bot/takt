import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useI18n } from '../../i18n/context'
import type { Station, Trip } from '../../types/transit'
import { flyToTrip, introCamera } from './camera'
import { animateTripDrawing } from './drawAnimation'
import { createGlobeStyle, LABEL_LAYERS, labelText } from './globeStyle'
import { tripPoints } from './tripFeatures'
import { addTripLayers, setTripData } from './tripLayers'
import { hideTrip, highlightTrip } from './tripVisibility'
import './Globe.css'

export interface GlobeSelection {
  tripId: number
  /** Changes on every tap so a repeated tap flies there again. */
  nonce: number
  /** Draw the route progressively after flying there (newly added trip). */
  animate?: boolean
}

interface GlobeProps {
  /** null while trips are still loading. */
  trips: Trip[] | null
  stations: Station[]
  selection: GlobeSelection | null
  /** Space in px covered by UI at the top (header) and bottom (collapsed sheet). */
  topInset: number
  bottomInset: number
}

export function Globe({ trips, stations, selection, topInset, bottomInset }: GlobeProps) {
  const { locale } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const introDone = useRef(false)
  const [loaded, setLoaded] = useState(false)
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createGlobeStyle(locale),
      center: [12, 30],
      zoom: 1,
      attributionControl: { compact: true },
    })
    map.setPadding({ top: topInset, bottom: bottomInset, left: 0, right: 0 })
    // Tile requests fail while offline — expected, so don't flood the console. Log everything else.
    map.on('error', (e) => {
      if (navigator.onLine) console.warn('Map error', e.error)
    })
    mapRef.current = map
    // Dev-only handle for browser tests.
    if (import.meta.env.DEV) (window as unknown as { __taktMap?: MapLibreMap }).__taktMap = map
    // Offline-first: add our layers as soon as the style is parsed. The 'load' event would wait for
    // basemap tiles, so trips would never appear while the tile server is slow or unreachable.
    map.once('style.load', () => setLoaded(true))
    return () => {
      map.remove()
      mapRef.current = null
      introDone.current = false
      setLoaded(false)
    }
    // Locale and insets are applied without recreating the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Routes and stations; the first time trips arrive, frame them all.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded || !trips) return
    if (map.getSource('trips')) setTripData(map, trips, stationsById)
    else addTripLayers(map, trips, stationsById)
    if (!introDone.current) {
      introDone.current = true
      introCamera(map, trips.flatMap((t) => tripPoints(t, stationsById)))
    }
  }, [loaded, trips, stationsById])

  // Label language follows the UI language.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded) return
    for (const id of LABEL_LAYERS) map.setLayoutProperty(id, 'text-field', labelText(locale))
  }, [loaded, locale])

  // Selected trip: highlight, fly to it, optionally draw it.
  const selectedTrip = trips?.find((t) => t.id === selection?.tripId)
  useEffect(() => {
    const map = mapRef.current
    // Trip layers exist only once trips have loaded.
    if (!map || !loaded || !map.getLayer('trip-core')) return
    highlightTrip(map, selection?.tripId ?? null)
    const points = selectedTrip ? tripPoints(selectedTrip, stationsById) : []
    if (!selectedTrip || points.length < 2) return

    // A new trip stays hidden while flying there, then draws itself.
    const tripId = selectedTrip.id!
    if (selection?.animate) hideTrip(map, tripId)
    let cancelDrawing = () => hideTrip(map, null)
    let active = true
    flyToTrip(map, points).then(() => {
      if (active && selection?.animate) cancelDrawing = animateTripDrawing(map, tripId)
    })
    return () => {
      active = false
      cancelDrawing()
    }
    // Re-run for a new selection or when the selected trip's data arrives — not on other updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, selection, selectedTrip])

  return <div ref={containerRef} className="globe" />
}
