import { textScale } from '../../lib/textScale'
import type { ExpressionSpecification, FilterSpecification, GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { TRANSITOUS_SOURCES_URL } from '../../api/transitous'
import { readTokens } from '../../lib/tokens'
import type { Theme } from '../../settings/useTheme'
import type { Station, Trip } from '../../types/transit'
import { FONT_MEDIUM } from './mapStyle'
import { lineFeatures, pointFeatures } from './tripFeatures'

export const LINES = 'trip-lines'
export const POINTS = 'trip-points'
/** Layers a tap on a route is tested against. */
export const LINE_LAYERS = ['trip-line', 'trip-line-dashed', 'trip-casing']
export const STOP_LAYERS = ['trip-stop', 'trip-end']
const HITBOX = 'trip-point-hitbox'

/** Line width: visible on the whole globe, a bit stronger at street level. */
const lineWidth = (extra = 0): ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 0, 1.8 + extra, 8, 2.8 + extra, 14, 4.5 + extra]

/**
 * Trips on the map: lines in the text color with a light casing, start/end as dark dots with a light
 * core, stops in between as small light dots with a dark ring. See docs/DESIGN.md → Map.
 */
/** `middleLon`: longitude of the middle of the framed points (labels turn towards it). */
export function addTripLayers(map: MapLibreMap, trips: Trip[], stations: Map<string, Station>, theme: Theme, span: LonSpan = { west: -180, east: 180 }) {
  const c = readTokens(['--color-text', '--color-surface', '--map-land'], theme)
  const ink = c['--color-text']
  const paper = c['--color-surface']

  map.addSource(LINES, {
    type: 'geojson',
    data: lineFeatures(trips, stations),
    // Barely simplify per tile: the line should hug the real track (MapLibre's default is 0.375 px).
    tolerance: 0.1,
    attribution: `Routing: <a href="${TRANSITOUS_SOURCES_URL}" target="_blank" rel="noopener">Transitous</a>`,
  })
  map.addSource(POINTS, { type: 'geojson', data: pointFeatures(trips, stations) })

  const lineLayout = { 'line-cap': 'round', 'line-join': 'round' } as const
  map.addLayer({
    id: 'trip-casing',
    type: 'line',
    source: LINES,
    layout: lineLayout,
    paint: { 'line-color': paper, 'line-width': lineWidth(3.5) },
  })
  map.addLayer({
    id: 'trip-line',
    type: 'line',
    source: LINES,
    filter: ['!', ['get', 'dashed']],
    layout: lineLayout,
    paint: { 'line-color': ink, 'line-width': lineWidth() },
  })
  map.addLayer({
    id: 'trip-line-dashed',
    type: 'line',
    source: LINES,
    filter: ['get', 'dashed'],
    layout: { 'line-join': 'round' },
    paint: { 'line-color': ink, 'line-width': lineWidth(), 'line-dasharray': [1.6, 1.6] },
  })

  map.addLayer({
    id: 'trip-stop',
    type: 'circle',
    source: POINTS,
    paint: {
      'circle-color': paper,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 2.5, 12, 4],
      'circle-stroke-color': ink,
      'circle-stroke-width': 1.6,
      'circle-pitch-alignment': 'map',
    },
  })
  map.addLayer({
    id: 'trip-end',
    type: 'circle',
    source: POINTS,
    paint: {
      'circle-color': ink,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 3.5, 8, 5.5, 14, 7],
      'circle-stroke-color': paper,
      'circle-stroke-width': 1.5,
      'circle-pitch-alignment': 'map',
    },
  })
  map.addLayer({
    id: 'trip-end-core',
    type: 'circle',
    source: POINTS,
    paint: {
      'circle-color': paper,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 1.2, 8, 2, 14, 2.6],
      'circle-pitch-alignment': 'map',
    },
  })

  // Labels. An invisible icon over each dot reserves its space, so names never cover a stop.
  const size = 14
  if (!map.hasImage(HITBOX)) map.addImage(HITBOX, { width: size, height: size, data: new Uint8Array(size * size * 4) })
  map.addLayer({
    id: 'trip-label',
    type: 'symbol',
    source: POINTS,
    layout: {
      'icon-image': HITBOX,
      'icon-allow-overlap': true,
      'text-font': FONT_MEDIUM,
      'text-size': 12 * textScale(),
      'text-variable-anchor-offset': labelSides(span),
      'text-justify': 'auto',
      'text-optional': true,
      'text-max-width': 9,
      // Start, end and changes win label collisions over the stops in between.
      'symbol-sort-key': ['case', ['==', ['get', 'kind'], 'end'], 0, 1],
    },
    paint: { 'text-color': ink, 'text-halo-color': c['--map-land'], 'text-halo-width': 1.5 },
  })
}

// Anchor and offset (in ems) pairs: "right" means the text ends at the dot, i.e. sits left of it.
/**
 * Label places beside a stop dot, best first. Diagonally above (then below) towards the middle of
 * the frame: a route leaving the dot sideways or up/down never runs under the name, as it would
 * with a label straight beside or above the dot. Then straight inwards, above, below, outwards.
 */
const WEST_FIRST = ['bottom-left', [0.45, -0.35], 'top-left', [0.45, 0.35], 'left', [0.9, 0], 'bottom', [0, -0.9], 'top', [0, 0.9], 'right', [-0.9, 0]]
const EAST_FIRST = ['bottom-right', [-0.45, -0.35], 'top-right', [-0.45, 0.35], 'right', [-0.9, 0], 'bottom', [0, -0.9], 'top', [0, 0.9], 'left', [0.9, 0]]
/** Near an edge: only the places that run inwards (rather no label than half a label). */
const WEST_EDGE = WEST_FIRST.slice(0, 6)
const EAST_EDGE = EAST_FIRST.slice(0, 6)
/** The outer share of the framed width that counts as "near the edge". */
const EDGE_SHARE = 0.25

/** The framed longitudes, for placing labels. */
export interface LonSpan {
  west: number
  east: number
}

/**
 * Labels beside their dot, towards the middle of what the camera frames: points east of it try
 * the left side first, the others the right. Points in the outer quarter never fall back to the
 * outward side, so a name never runs off a tightly framed map.
 */
function labelSides({ west, east }: LonSpan): ExpressionSpecification {
  const middle = (west + east) / 2
  const edge = (east - west) * EDGE_SHARE
  const lon: ExpressionSpecification = ['get', 'lon']
  return [
    'case',
    ['<', lon, west + edge], ['literal', WEST_EDGE],
    ['>', lon, east - edge], ['literal', EAST_EDGE],
    ['>', lon, middle], ['literal', EAST_FIRST],
    ['literal', WEST_FIRST],
  ]
}

export function setLabelSides(map: MapLibreMap, span: LonSpan) {
  if (map.getLayer('trip-label')) map.setLayoutProperty('trip-label', 'text-variable-anchor-offset', labelSides(span))
}

export function setTripData(map: MapLibreMap, trips: Trip[], stations: Map<string, Station>) {
  map.getSource<GeoJSONSource>(LINES)?.setData(lineFeatures(trips, stations))
  map.getSource<GeoJSONSource>(POINTS)?.setData(pointFeatures(trips, stations))
}

/**
 * Overview (focus null): every trip at full strength, start/end dots, one city label per city,
 * stops only from street-ish zoom on. Detail: only the focused trip, with all its stops named.
 */
export function setFocus(map: MapLibreMap, focus: number | null) {
  const isFocus: ExpressionSpecification = ['==', ['get', 'tripId'], focus ?? 'none']
  // In the detail only the focused trip is drawn: other routes would read like railways.
  const lineOpacity = focus == null ? 1 : (['case', isFocus, 1, 0] as ExpressionSpecification)
  for (const id of ['trip-line', 'trip-line-dashed']) {
    map.setPaintProperty(id, 'line-opacity', lineOpacity)
    map.setLayoutProperty(id, 'line-sort-key', ['case', isFocus, 1, 0])
  }
  map.setPaintProperty('trip-casing', 'line-opacity', focus == null ? 1 : ['case', isFocus, 1, 0])
  map.setLayoutProperty('trip-casing', 'line-sort-key', ['case', isFocus, 1, 0])

  const kind = (k: string): FilterSpecification => ['==', ['get', 'kind'], k]
  const ofFocus = (f: FilterSpecification): FilterSpecification => (focus == null ? f : (['all', f, isFocus] as FilterSpecification))
  map.setFilter('trip-end', ofFocus(kind('end')))
  map.setFilter('trip-end-core', ofFocus(kind('end')))
  map.setFilter('trip-stop', ofFocus(kind('stop')))
  map.setLayerZoomRange('trip-stop', focus == null ? 10 : 0, 24)

  map.setFilter('trip-label', focus == null ? ['!=', ['get', 'place'], ''] : isFocus)
  map.setLayoutProperty('trip-label', 'text-field', ['get', focus == null ? 'place' : 'name'])
  map.setLayerZoomRange('trip-label', focus == null ? 3 : 0, 24)
}
