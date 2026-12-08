import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useI18n } from '../../i18n/context'
import type { Station, Trip } from '../../types/transit'
import { createGlobeStyle, LABEL_LAYERS, labelText } from './globeStyle'
import { startIdleSpin } from './idleSpin'
import { addTripLayers, flyToTrip, highlightTrip, setTripData, tripPath } from './tripLayers'
import './Globe.css'

interface GlobeProps {
  trips: Trip[]
  stations: Station[]
  /** Trip to highlight and fly to; `nonce` lets a repeated tap fly there again. */
  selection: { tripId: number; nonce: number } | null
  /** Height in px covered by UI at the bottom (e.g. the collapsed sheet). */
  bottomInset: number
}

export function Globe({ trips, stations, selection, bottomInset }: GlobeProps) {
  const { locale } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const stopSpinRef = useRef<() => void>(() => {})
  const [loaded, setLoaded] = useState(false)
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createGlobeStyle(locale),
      center: [12, 30],
      // Fit the whole globe on a phone; a bit closer on wide screens.
      zoom: window.innerWidth < 600 ? 0.65 : 1.2,
      attributionControl: { compact: true },
    })
    // Keep the globe centered in the area above the bottom sheet.
    map.setPadding({ top: 72, bottom: bottomInset, left: 0, right: 0 })
    mapRef.current = map
    stopSpinRef.current = startIdleSpin(map)
    map.once('load', () => setLoaded(true))
    return () => {
      stopSpinRef.current()
      map.remove()
      mapRef.current = null
      setLoaded(false)
    }
    // Locale changes are applied below without recreating the map.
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

  // Selected trip: highlight and fly to it.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded) return
    const tripId = selection?.tripId ?? null
    highlightTrip(map, tripId)
    const trip = trips.find((t) => t.id === tripId)
    const path = trip && tripPath(trip, stationsById)
    if (path) {
      stopSpinRef.current()
      flyToTrip(map, path)
    }
    // Only react to a new selection, not to later data updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, selection])

  return <div ref={containerRef} className="globe" />
}
