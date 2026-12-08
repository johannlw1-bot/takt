import type { FeatureCollection } from 'geojson'
import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { TRANSITOUS_SOURCES_URL } from '../../api/transitous'
import { readToken } from '../../lib/tokens'
import type { Station, Trip } from '../../types/transit'
import { legFeatures, stationFeatures } from './tripFeatures'

export const TRIPS = 'trips'
export const DRAWING = 'trip-drawing'
const STATIONS = 'stations'
const STATION_ICON = 'station-hitbox'

/** Line width that never drops below a visible minimum when zoomed far out; older trips thinner. */
const width = (z0: number, z6: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  0,
  ['*', z0, ['interpolate', ['linear'], ['get', 'recency'], 0, 0.7, 1, 1]],
  6,
  ['*', z6, ['interpolate', ['linear'], ['get', 'recency'], 0, 0.55, 1, 1]],
]

const lineLayout = { 'line-cap': 'round', 'line-join': 'round' } as const

function addLineLayers(map: MapLibreMap, source: string, prefix: string) {
  map.addLayer({
    id: `${prefix}-glow`,
    type: 'line',
    source,
    layout: lineLayout,
    paint: {
      'line-color': ['get', 'color'],
      'line-width': width(9, 16),
      'line-blur': width(6, 10),
      'line-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.6, 6, 0.4],
    },
  })
  map.addLayer({
    id: `${prefix}-core`,
    type: 'line',
    source,
    filter: ['!', ['get', 'dashed']],
    layout: lineLayout,
    paint: { 'line-color': ['get', 'core'], 'line-width': width(2, 3) },
  })
  map.addLayer({
    id: `${prefix}-core-dashed`,
    type: 'line',
    source,
    filter: ['get', 'dashed'],
    layout: { 'line-join': 'round' },
    paint: { 'line-color': ['get', 'core'], 'line-width': width(2, 3), 'line-dasharray': [2, 2] },
  })
}

/** Add route, station and drawing-animation layers to a loaded map. */
export function addTripLayers(map: MapLibreMap, trips: Trip[], stations: Map<string, Station>) {
  const text = readToken('--color-text')
  const bg = readToken('--color-bg')
  const empty: FeatureCollection = { type: 'FeatureCollection', features: [] }

  map.addSource(TRIPS, {
    type: 'geojson',
    data: legFeatures(trips, stations),
    attribution: `Routing: <a href="${TRANSITOUS_SOURCES_URL}" target="_blank" rel="noopener">Transitous</a>`,
  })
  map.addSource(DRAWING, { type: 'geojson', data: empty })
  map.addSource(STATIONS, { type: 'geojson', data: stationFeatures(trips, stations) })

  addLineLayers(map, TRIPS, 'trip')
  addLineLayers(map, DRAWING, 'drawing')

  // Dots: small when zoomed far out so short routes stay visible as lines.
  const radius = (z0: number, z6: number): ExpressionSpecification => [
    'interpolate', ['linear'], ['zoom'],
    0, ['+', z0, ['*', 0.5, ['-', ['get', 'visits'], 1]]],
    6, ['+', z6, ['*', 1.5, ['-', ['get', 'visits'], 1]]],
  ]
  map.addLayer({
    id: 'station-glow',
    type: 'circle',
    source: STATIONS,
    paint: { 'circle-color': text, 'circle-radius': radius(4, 9), 'circle-blur': 1, 'circle-opacity': 0.35 },
  })
  map.addLayer({
    id: 'station-dot',
    type: 'circle',
    source: STATIONS,
    paint: {
      'circle-color': text,
      'circle-radius': radius(1.8, 3.5),
      'circle-stroke-color': bg,
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 0, 0.8, 6, 1.5],
    },
  })

  // Labels for trip cities. An invisible icon over each dot reserves its space, and this layer sits
  // above the basemap labels, so it wins collisions: basemap names never cover a station dot.
  const size = 14
  map.addImage(STATION_ICON, { width: size, height: size, data: new Uint8Array(size * size * 4) })
  map.addLayer({
    id: 'station-label',
    type: 'symbol',
    source: STATIONS,
    minzoom: 3,
    layout: {
      'icon-image': STATION_ICON,
      'icon-allow-overlap': true,
      'text-field': ['get', 'label'],
      'text-font': ['Inter Medium'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 3, 11, 8, 13],
      'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
      'text-radial-offset': 0.9,
      'text-justify': 'auto',
      'text-optional': true,
    },
    paint: {
      'text-color': text,
      'text-opacity': 0.9,
      'text-halo-color': bg,
      'text-halo-width': 1.4,
    },
  })
}

export function setTripData(map: MapLibreMap, trips: Trip[], stations: Map<string, Station>) {
  map.getSource<GeoJSONSource>(TRIPS)?.setData(legFeatures(trips, stations))
  map.getSource<GeoJSONSource>(STATIONS)?.setData(stationFeatures(trips, stations))
}
