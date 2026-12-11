import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl, { type Map as MapLibreMap, type MapGeoJSONFeature, type PaddingOptions } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useI18n } from '../../i18n/context'
import { tripPoints } from '../../lib/tripGeometry'
import { useSettings } from '../../settings/context'
import type { LonLat, Station, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import { fitPoints, globeView } from './camera'
import { createMapStyle, LABEL_LAYERS, labelText } from './mapStyle'
import { addTripLayers, LINE_LAYERS, setFocus, setLabelSides, setTripData, STOP_LAYERS, type LonSpan } from './tripLayers'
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

/** Tap tolerance in px, finger-sized. */
const HIT = 12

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

  const allPoints = useMemo(() => trips.flatMap((trip) => tripPoints(trip, stations)), [trips, stations])
  const focusTrip = trips.find((trip) => trip.id === focusTripId)
  const focusPoints = useMemo(() => (focusTrip ? tripPoints(focusTrip, stations) : []), [focusTrip, stations])

  // Create the map once, looking at the globe.
  useEffect(() => {
    if (!containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createMapStyle(locale, theme),
      ...globeView(focusPoints.length ? focusPoints : allPoints),
      attributionControl: false,
      cooperativeGestures: cooperative,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      locale: {
        'CooperativeGesturesHandler.MobileHelpText': t('map.twoFingers'),
        'CooperativeGesturesHandler.WindowsHelpText': t('map.ctrlScroll'),
        'CooperativeGesturesHandler.MacHelpText': t('map.cmdScroll'),
      },
    })
    map.touchZoomRotate.disableRotation()
    // Tile requests fail while offline — expected, so don't flood the console. Log everything else.
    map.on('error', (e) => {
      if (navigator.onLine) console.warn('Map error', e.error)
    })
    // Offline-first: our layers go in as soon as the style is parsed, not after the tiles ('load').
    map.on('style.load', () => setStyleVersion((v) => v + 1))
    map.on('click', (e) => {
      const box: [[number, number], [number, number]] = [
        [e.point.x - HIT, e.point.y - HIT],
        [e.point.x + HIT, e.point.y + HIT],
      ]
      const { onSelectTrip: selectTrip, onSelectStop: selectStop } = handlers.current
      const stop = selectStop && first(map.queryRenderedFeatures(box, { layers: STOP_LAYERS }))
      if (stop && selectStop) return selectStop(stop.properties as StopPick)
      const line = selectTrip && first(map.queryRenderedFeatures(box, { layers: LINE_LAYERS }))
      if (line && selectTrip) selectTrip(line.properties.tripId as number)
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
  const span = useRef<LonSpan>({ west: -180, east: 180 })
  const frame = (map: MapLibreMap, points: LonLat[], opts: { maxZoom: number; animate: boolean }) => {
    if (points.length < 2) return
    // A loop, not Math.min(...): full-resolution tracks have hundreds of thousands of points.
    let west = Infinity
    let east = -Infinity
    for (const [lon] of points) {
      if (lon < west) west = lon
      if (lon > east) east = lon
    }
    span.current = { west, east }
    setLabelSides(map, span.current)
    fitPoints(map, points, padding, opts)
  }

  // Trip layers after every style load; data updates in place.
  const layersVersion = useRef(0)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleVersion) return
    if (layersVersion.current !== styleVersion) {
      layersVersion.current = styleVersion
      addTripLayers(map, trips, stations, styledTheme.current, span.current)
    } else {
      setTripData(map, trips, stations)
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

  // Camera: the focused trip, or (overview) all trips, zooming in from the globe on first show.
  const framedFor = useRef<string | null>(null)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !styleVersion) return
    // Frame anew when trips come or go (first trip, an import saving one by one, a delete); a
    // single saved trip is then flown to by the flyTo effect below, which runs after this one.
    const demo = trips.some((trip) => trip.source === 'demo')
    const key = focusTripId == null ? `all:${trips.length}:${demo}` : `trip:${focusTripId}`
    if (framedFor.current === key) return
    const first = framedFor.current === null
    framedFor.current = key
    if (focusTripId != null) frame(map, focusPoints, { maxZoom: 15, animate: !first })
    else frame(map, allPoints, { maxZoom: 6.5, animate: true })
    // Padding is applied with the next framing, not on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleVersion, focusTripId, focusPoints, allPoints, trips])

  // Fly to a trip on request (overview).
  const flownTo = useRef<number | null>(null)
  useEffect(() => {
    const map = mapRef.current
    const trip = trips.find((tr) => tr.id === flyTo?.tripId)
    if (!map || !styleVersion || !trip || !flyTo || flownTo.current === flyTo.nonce) return
    flownTo.current = flyTo.nonce
    frame(map, tripPoints(trip, stations), { maxZoom: 12, animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleVersion, flyTo, trips, stations])

  return (
    <div className="trip-map">
      <div ref={containerRef} className="trip-map__canvas" role="region" aria-label={t('map.label')} />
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

function first(features: MapGeoJSONFeature[]): MapGeoJSONFeature | undefined {
  return features[0]
}
