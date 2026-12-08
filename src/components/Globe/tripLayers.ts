import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from 'maplibre-gl'
import type { FeatureCollection, LineString, Point } from 'geojson'
import { greatCircle, type LonLat } from '../../lib/greatCircle'
import { lighten, readToken } from '../../lib/tokens'
import type { Station, Trip } from '../../types/transit'

const TRIPS = 'trips'
const STATIONS = 'stations'

export function tripPath(trip: Trip, stations: Map<string, Station>): LonLat[] | null {
  if (trip.path) return trip.path
  const a = stations.get(trip.originId)
  const b = stations.get(trip.destinationId)
  return a && b ? greatCircle([a.lon, a.lat], [b.lon, b.lat]) : null
}

function tripFeatures(trips: Trip[], stations: Map<string, Station>) {
  // Recency 0 (oldest) … 1 (newest): older trips are drawn thinner.
  const byDate = [...trips].sort((a, b) => a.departure.localeCompare(b.departure))
  const recency = new Map(byDate.map((t, i) => [t.id, byDate.length > 1 ? i / (byDate.length - 1) : 1]))

  const collection: FeatureCollection<LineString> = { type: 'FeatureCollection', features: [] }
  for (const trip of trips) {
    const path = tripPath(trip, stations)
    if (!path) continue
    const color = readToken(`--mode-${trip.mode}`)
    collection.features.push({
      type: 'Feature',
      id: trip.id,
      properties: { color, core: lighten(color, 0.35), recency: recency.get(trip.id) ?? 1 },
      geometry: { type: 'LineString', coordinates: path },
    })
  }
  return collection
}

function stationFeatures(trips: Trip[], stations: Map<string, Station>) {
  // Visit count drives dot size: more visits, bigger dot.
  const visits = new Map<string, number>()
  for (const t of trips) {
    for (const id of [t.originId, t.destinationId]) visits.set(id, (visits.get(id) ?? 0) + 1)
  }
  const collection: FeatureCollection<Point> = { type: 'FeatureCollection', features: [] }
  for (const [id, count] of visits) {
    const s = stations.get(id)
    if (!s) continue
    collection.features.push({
      type: 'Feature',
      properties: { visits: count },
      geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
    })
  }
  return collection
}

/** Add trip routes (glow + core line) and station dots to a loaded map. */
export function addTripLayers(map: MapLibreMap, trips: Trip[], stations: Map<string, Station>) {
  const text = readToken('--color-text')
  const bg = readToken('--color-bg')
  const widthScale = ['interpolate', ['linear'], ['get', 'recency'], 0, 0.55, 1, 1] as const
  const byZoom = (z0: number, z6: number) =>
    ['interpolate', ['linear'], ['zoom'], 0, ['*', z0, widthScale], 6, ['*', z6, widthScale]] as never

  map.addSource(TRIPS, { type: 'geojson', data: tripFeatures(trips, stations) })
  map.addSource(STATIONS, { type: 'geojson', data: stationFeatures(trips, stations) })

  const lineLayout = { 'line-cap': 'round', 'line-join': 'round' } as const
  map.addLayer({
    id: 'trip-glow',
    type: 'line',
    source: TRIPS,
    layout: lineLayout,
    paint: {
      'line-color': ['get', 'color'],
      'line-width': byZoom(7, 16),
      'line-blur': byZoom(5, 10),
      'line-opacity': 0.4,
    },
  })
  map.addLayer({
    id: 'trip-core',
    type: 'line',
    source: TRIPS,
    layout: lineLayout,
    paint: { 'line-color': ['get', 'core'], 'line-width': byZoom(1.6, 3) },
  })

  const radius = (base: number) =>
    ['+', base, ['*', 1.5, ['-', ['get', 'visits'], 1]]] as never
  map.addLayer({
    id: 'station-glow',
    type: 'circle',
    source: STATIONS,
    paint: { 'circle-color': text, 'circle-radius': radius(9), 'circle-blur': 1, 'circle-opacity': 0.35 },
  })
  map.addLayer({
    id: 'station-dot',
    type: 'circle',
    source: STATIONS,
    paint: {
      'circle-color': text,
      'circle-radius': radius(3.5),
      'circle-stroke-color': bg,
      'circle-stroke-width': 1.5,
    },
  })
}

export function setTripData(map: MapLibreMap, trips: Trip[], stations: Map<string, Station>) {
  map.getSource<GeoJSONSource>(TRIPS)?.setData(tripFeatures(trips, stations))
  map.getSource<GeoJSONSource>(STATIONS)?.setData(stationFeatures(trips, stations))
}

/** Dim every route except the selected one (null = all fully visible). */
export function highlightTrip(map: MapLibreMap, tripId: number | null) {
  const selected = tripId == null ? true : ['==', ['id'], tripId]
  map.setPaintProperty('trip-core', 'line-opacity', ['case', selected, 1, 0.3])
  map.setPaintProperty('trip-glow', 'line-opacity', ['case', selected, 0.4, 0.1])
}

/** Fly the globe so the whole route is visible (map padding already reserves header/sheet space). */
export function flyToTrip(map: MapLibreMap, path: LonLat[]) {
  const bounds = new maplibregl.LngLatBounds(path[0], path[0])
  for (const p of path) bounds.extend(p)
  map.fitBounds(bounds, {
    padding: { top: 48, bottom: 48, left: 48, right: 48 },
    maxZoom: 7,
    duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2200,
    essential: false,
  })
}
