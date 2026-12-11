import { textScale } from '../../lib/textScale'
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl'
import { readTokens } from '../../lib/tokens'
import type { Theme } from '../../settings/useTheme'

/** Label layer ids whose text follows the UI language. */
export const LABEL_LAYERS = ['label-water', 'label-country', 'label-city', 'label-town', 'label-village'] as const

export const FONT_REGULAR = ['Geist Regular']
export const FONT_MEDIUM = ['Geist Medium']

const MAP_TOKENS = [
  '--map-land',
  '--map-water',
  '--map-road',
  '--map-road-casing',
  '--map-rail',
  '--map-boundary',
  '--map-label',
  '--map-space',
] as const

/** Localized place name; only Latin-script fallbacks so we stay within the bundled glyph ranges. */
export const labelText = (locale: string): ExpressionSpecification => [
  'coalesce',
  ['get', `name:${locale}`],
  ['get', 'name:en'],
  ['get', 'name:latin'],
]

/** Per-class values at each zoom stop. Zoom must be the outer interpolation, the class the inner match. */
const byClassAndZoom = (classes: string[][], stops: [number, ...number[]][]): ExpressionSpecification => [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  ...stops.flatMap(([zoom, ...values]): (number | ExpressionSpecification)[] => [
    zoom,
    ['match', ['get', 'class'], ...classes.flatMap((cls, i) => [cls, values[i]]), values[classes.length]] as unknown as ExpressionSpecification,
  ]),
]

const roadClass = (...classes: string[]): ExpressionSpecification => ['in', ['get', 'class'], ['literal', classes]]

const ROADS = roadClass('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service')

/** Road width per class (px), from mid zoom to street level. */
const ROAD_WIDTH = byClassAndZoom(
  [['motorway', 'trunk'], ['primary', 'secondary'], ['tertiary']],
  // zoom, motorway/trunk, primary/secondary, tertiary, everything else
  [
    [5, 0.6, 0, 0, 0],
    [8, 1.2, 0.5, 0, 0],
    [10, 2, 1.2, 0.4, 0],
    [12, 3.5, 2, 1.5, 0.3],
    [14, 7, 5, 3.5, 2],
    [18, 22, 18, 14, 10],
  ],
)

/** zoom, river, stream/canal */
const WATERWAY_WIDTH = byClassAndZoom([['river']], [
  [7, 0.6, 0],
  [11, 2, 0.3],
  [16, 6, 2],
])

/** Place labels: class, first zoom, text size at that zoom and six levels later. */
const PLACES = [
  ['label-city', 'city', 4, 11, 14],
  ['label-town', 'town', 8, 10.5, 13],
  ['label-village', 'village', 11, 10, 12],
] as const

/**
 * Map style "Stein" on OpenFreeMap vector tiles (OpenMapTiles schema), in the globe projection.
 * Pale land, grey-blue water, white roads with a fine casing, quiet dashed railways, small muted
 * names, no POIs. Colors come from the map tokens of the given theme. See docs/DESIGN.md → Map.
 */
export function createMapStyle(locale: string, theme: Theme): StyleSpecification {
  // Labels grow with a larger system text size, like the rest of the app.
  const k = textScale()
  const c = readTokens(MAP_TOKENS, theme)
  const labelPaint = {
    'text-color': c['--map-label'],
    'text-halo-color': c['--map-land'],
    'text-halo-width': 1.2,
  }

  const placeLayers: LayerSpecification[] = PLACES.map(([id, cls, minzoom, small, large]) => ({
    id,
    type: 'symbol',
    source: 'openfreemap',
    'source-layer': 'place',
    minzoom,
    filter: ['==', ['get', 'class'], cls],
    layout: {
      'text-field': labelText(locale),
      'text-font': FONT_REGULAR,
      'text-size': ['interpolate', ['linear'], ['zoom'], minzoom, small * k, minzoom + 6, large * k],
      'text-max-width': 8,
    },
    paint: labelPaint,
  }))

  return {
    version: 8,
    projection: { type: 'globe' },
    // No glowing atmosphere: the globe sits on the app background with only a faint rim.
    sky: {
      'sky-color': c['--map-space'],
      'horizon-color': c['--map-space'],
      'fog-color': c['--map-space'],
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.35, 4, 0.2, 7, 0],
    },
    glyphs: `${import.meta.env.BASE_URL}fonts/{fontstack}/{range}.pbf`,
    sources: {
      openfreemap: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution:
          '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
      },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': c['--map-land'] } },
      {
        id: 'water',
        type: 'fill',
        source: 'openfreemap',
        'source-layer': 'water',
        paint: { 'fill-color': c['--map-water'] },
      },
      {
        id: 'waterway',
        type: 'line',
        source: 'openfreemap',
        'source-layer': 'waterway',
        minzoom: 7,
        filter: ['!=', ['get', 'intermittent'], 1],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c['--map-water'],
          'line-width': WATERWAY_WIDTH,
        },
      },
      {
        id: 'boundary-country',
        type: 'line',
        source: 'openfreemap',
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        paint: {
          'line-color': c['--map-boundary'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 6, 1, 10, 1.4],
        },
      },
      {
        id: 'road-casing',
        type: 'line',
        source: 'openfreemap',
        'source-layer': 'transportation',
        minzoom: 7,
        filter: ROADS,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c['--map-road-casing'],
          'line-gap-width': ROAD_WIDTH,
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.4, 14, 1],
        },
      },
      {
        id: 'road',
        type: 'line',
        source: 'openfreemap',
        'source-layer': 'transportation',
        minzoom: 5,
        filter: ROADS,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c['--map-road'], 'line-width': ROAD_WIDTH },
      },
      {
        id: 'rail',
        type: 'line',
        source: 'openfreemap',
        'source-layer': 'transportation',
        minzoom: 7,
        filter: ['all', roadClass('rail', 'transit'), ['!=', ['get', 'brunnel'], 'tunnel']],
        paint: {
          'line-color': c['--map-rail'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.6, 14, 1.4],
          'line-dasharray': [3, 2],
        },
      },
      {
        id: 'label-water',
        type: 'symbol',
        source: 'openfreemap',
        'source-layer': 'water_name',
        minzoom: 9,
        layout: {
          'text-field': labelText(locale),
          'text-font': FONT_REGULAR,
          'text-size': 11 * k,
          'symbol-placement': 'point',
          'text-max-width': 8,
        },
        paint: labelPaint,
      },
      {
        id: 'label-country',
        type: 'symbol',
        source: 'openfreemap',
        'source-layer': 'place',
        minzoom: 2.5,
        maxzoom: 7,
        filter: ['==', ['get', 'class'], 'country'],
        layout: {
          'text-field': labelText(locale),
          'text-font': FONT_MEDIUM,
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10 * k, 6, 12 * k],
          'text-letter-spacing': 0.08,
          'text-transform': 'uppercase',
          'text-max-width': 8,
        },
        paint: labelPaint,
      },
      ...placeLayers,
    ],
  }
}
