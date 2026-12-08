import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import { readToken } from '../../lib/tokens'

/** Label layer ids whose text follows the UI language. */
export const LABEL_LAYERS = ['label-country', 'label-city'] as const

/** Localized place name; only Latin-script fallbacks so we stay within the bundled glyph ranges. */
export const labelText = (locale: string): ExpressionSpecification => [
  'coalesce',
  ['get', `name:${locale}`],
  ['get', 'name:en'],
  ['get', 'name:latin'],
]

/**
 * Dark "Nachtzug" globe on OpenFreeMap vector tiles (OpenMapTiles schema).
 * Clear land/sea contrast, faint borders, sparse Inter labels from mid zoom. See docs/DESIGN.md.
 */
export function createGlobeStyle(locale: string): StyleSpecification {
  const bg = readToken('--color-bg')
  const land = readToken('--color-land')
  const muted = readToken('--color-text-muted')

  const labelPaint = {
    'text-color': muted,
    'text-halo-color': bg,
    'text-halo-width': 1.2,
    'text-halo-blur': 0.5,
  }

  return {
    version: 8,
    projection: { type: 'globe' },
    glyphs: `${import.meta.env.BASE_URL}fonts/{fontstack}/{range}.pbf`,
    // Sun mostly behind the globe, slightly above: dark globe with a soft blue rim at the top.
    light: { anchor: 'viewport', position: [1.5, 165, 35] },
    sky: {
      'sky-color': '#16244a',
      'horizon-color': '#2b4d8f',
      'fog-color': bg,
      'sky-horizon-blend': 0.5,
      'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.9,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.6, 4, 0.4, 7, 0],
    },
    sources: {
      openfreemap: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
        attribution:
          '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
      },
    },
    layers: [
      // Land is the background; water polygons are painted on top in the app background color.
      { id: 'land', type: 'background', paint: { 'background-color': land } },
      {
        id: 'water',
        type: 'fill',
        source: 'openfreemap',
        'source-layer': 'water',
        paint: { 'fill-color': bg },
      },
      {
        id: 'boundary-country',
        type: 'line',
        source: 'openfreemap',
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        paint: {
          'line-color': muted,
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0.12, 6, 0.28],
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 6, 0.9],
        },
      },
      {
        id: 'label-country',
        type: 'symbol',
        source: 'openfreemap',
        'source-layer': 'place',
        minzoom: 3,
        maxzoom: 8,
        filter: ['==', ['get', 'class'], 'country'],
        layout: {
          'text-field': labelText(locale),
          'text-font': ['Inter Medium'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10, 7, 13],
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.12,
          'text-max-width': 8,
        },
        paint: { ...labelPaint, 'text-opacity': 0.75 },
      },
      {
        id: 'label-city',
        type: 'symbol',
        source: 'openfreemap',
        'source-layer': 'place',
        minzoom: 4,
        filter: ['all', ['==', ['get', 'class'], 'city'], ['<=', ['get', 'rank'], 4]],
        layout: {
          'text-field': labelText(locale),
          'text-font': ['Inter Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 8, 13],
          'text-max-width': 8,
          'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
          'text-radial-offset': 0.6,
        },
        paint: labelPaint,
      },
    ],
  }
}
