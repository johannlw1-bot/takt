import type { Map as MapLibreMap, PaddingOptions } from 'maplibre-gl'
import { useEffect, useRef, type RefObject } from 'react'
import { tripPoints } from '../../lib/tripGeometry'
import type { LonLat, Station, Trip } from '../../types/transit'
import { fitPoints } from './camera'
import { setLabelSides, type LonSpan } from './tripLayers'

interface CameraInput {
  trips: Trip[]
  stations: Map<string, Station>
  focusTripId: number | null
  focusPoints: LonLat[]
  allPoints: LonLat[]
  flyTo?: { tripId: number; nonce: number } | null
  padding: PaddingOptions
}

/**
 * Where the map looks: the focused trip, or (overview) all trips, zooming in from the globe on
 * first show; framed anew when trips come or go; flies to a trip on request. Every framing also
 * turns the labels towards the middle of the frame (`spanRef`).
 */
export function useTripCamera(
  mapRef: RefObject<MapLibreMap | null>,
  styleVersion: number,
  spanRef: RefObject<LonSpan>,
  { trips, stations, focusTripId, focusPoints, allPoints, flyTo, padding }: CameraInput,
) {
  const frame = (map: MapLibreMap, points: LonLat[], opts: { maxZoom: number; animate: boolean }) => {
    if (points.length < 2) return
    // A loop, not Math.min(...): full-resolution tracks have hundreds of thousands of points.
    let west = Infinity
    let east = -Infinity
    for (const [lon] of points) {
      if (lon < west) west = lon
      if (lon > east) east = lon
    }
    spanRef.current = { west, east }
    setLabelSides(map, spanRef.current)
    fitPoints(map, points, padding, opts)
  }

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
}
