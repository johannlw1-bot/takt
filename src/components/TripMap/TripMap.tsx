import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Map as MapLibreMap, PaddingOptions } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useI18n } from '../../i18n/context'
import { mapSummary, summaryText } from '../../lib/mapSummary'
import { framingPoints } from '../../lib/tripGeometry'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import { globeView } from './camera'
import { createMapStyle, LABEL_LAYERS, labelText } from './mapStyle'
import { createTripMap } from './createTripMap'
import { addTripLayers, setFocus, setTripData, type LonSpan } from './tripLayers'
import { useTripCamera } from './useTripCamera'
import { useAttribution } from './useAttribution'
import './TripMap.css'

export interface StopPick {
  tripId: number
  leg: number
  stop: number
}

interface TripMapProps {
  trips: Trip[]
  stations: Map<string, Station>
  /** Detail: the trip the map is zoomed to (the others fade). null/undefined: overview of all trips. */
  focusTripId?: number | null
  /** Change it to fly to a trip in the overview (e.g. right after adding it). */
  flyTo?: { tripId: number; nonce: number } | null
  /** Space covered by UI on top of the map (buttons, sheet). */
  padding: PaddingOptions
  /** In a scrolling page: one finger scrolls the page, two move the map. */
  cooperative?: boolean
  /** Round +/- buttons on the right. */
  zoomButtons?: boolean
  onSelectTrip?: (tripId: number) => void
  onSelectStop?: (pick: StopPick) => void
  /** The map once its style is loaded (and again after a theme change), for overlays like the replay. */
  onMap?: (map: MapLibreMap) => void
}

/**
 * The one map of Transitly: MapLibre in the globe projection, from the whole Earth down to street level,
 * in the "Stein" style. Works offline for the routes (tiles fail gracefully). See docs/DESIGN.md → Map.
 */
export function TripMap(props: TripMapProps) {
  const { trips, stations, focusTripId = null, flyTo, padding, cooperative, zoomButtons, onSelectTrip, onSelectStop, onMap } = props
  const { t, locale } = useI18n()
  const { theme } = useSettings()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  // Bumped on every style (re)load; trip layers are (re)added then.
  const [styleVersion, setStyleVersion] = useState(0)
  const handlers = useRef({ onSelectTrip, onSelectStop })
  useEffect(() => {
    handlers.current = { onSelectTrip, onSelectStop }
  }, [onSelectTrip, onSelectStop])

  const allPoints = useMemo(() => trips.flatMap((trip) => framingPoints(trip, stations)), [trips, stations])
  const focusTrip = trips.find((trip) => trip.id === focusTripId)
  const focusPoints = useMemo(() => (focusTrip ? framingPoints(focusTrip, stations) : []), [focusTrip, stations])

  // Create the map once, looking at the globe.
  useEffect(() => {
    if (!containerRef.current) return
    const map = createTripMap({
      container: containerRef.current,
      style: createMapStyle(locale, theme),
      view: globeView(focusPoints.length ? focusPoints : allPoints),
      cooperative,
      help: { mobile: t('map.twoFingers'), windows: t('map.ctrlScroll'), mac: t('map.cmdScroll'), title: t('map.label') },
      onStyleLoad: () => setStyleVersion((v) => v + 1),
      handlers,
    })
    mapRef.current = map
    if (import.meta.env.DEV) (window as unknown as { __taktMap?: MapLibreMap }).__taktMap = map
    return () => {
      map.remove()
      mapRef.current = null
    }
    // Theme, locale, trips and camera changes are applied to the existing map below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useAttribution(mapRef, styleVersion > 0, trips, focusTripId)

  // A new theme means a new style; the trip layers follow on 'style.load'.
  const styledTheme = useRef(theme)
  useEffect(() => {
    const map = mapRef.current
    if (!map || styledTheme.current === theme) return
    styledTheme.current = theme
    map.setStyle(createMapStyle(locale, theme), { diff: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])

  // Labels turn towards the middle of what the camera frames (see setLabelSides).
  const spanRef = useRef<LonSpan>({ west: -180, east: 180 })

  // Trip layers after every style load; data updates in place.
  const layersVersion = useRef(0)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleVersion) return
    // The detail draws only its trip: sending every other full track (hidden there anyway) to the
    // map's worker took over a second with hundreds of trips.
    const drawn = focusTripId == null ? trips : trips.filter((trip) => trip.id === focusTripId)
    if (layersVersion.current !== styleVersion) {
      layersVersion.current = styleVersion
      addTripLayers(map, drawn, stations, styledTheme.current, spanRef.current)
    } else {
      setTripData(map, drawn, stations)
    }
    setFocus(map, focusTripId)
  }, [styleVersion, trips, stations, focusTripId])

  useEffect(() => {
    if (mapRef.current && styleVersion) onMap?.(mapRef.current)
  }, [styleVersion, onMap])

  // Label language follows the UI language.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleVersion) return
    for (const id of LABEL_LAYERS) map.setLayoutProperty(id, 'text-field', labelText(locale))
  }, [styleVersion, locale])

  const descId = useId()
  useTripCamera(mapRef, styleVersion, spanRef, { trips, stations, focusTripId, focusPoints, allPoints, flyTo, padding })

  return (
    <div className="trip-map">
      <div ref={containerRef} className="trip-map__canvas" role="region" aria-label={t('map.label')} aria-describedby={descId} />
      <p id={descId} className="sr-only">
        {summaryText(t, mapSummary(trips, stations, focusTripId))}
      </p>
      {zoomButtons && (
        <div className="trip-map__zoom" style={{ top: padding.top }}>
          <button type="button" className="icon-btn trip-map__zoom-button" onClick={() => mapRef.current?.zoomIn()} aria-label={t('map.zoomIn')} title={t('map.zoomIn')}>
            <Icon name="plus" />
          </button>
          <button type="button" className="icon-btn trip-map__zoom-button" onClick={() => mapRef.current?.zoomOut()} aria-label={t('map.zoomOut')} title={t('map.zoomOut')}>
            <Icon name="minus" />
          </button>
        </div>
      )}
    </div>
  )
}
