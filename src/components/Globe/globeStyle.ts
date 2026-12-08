import type { StyleSpecification } from 'maplibre-gl'

/** Read a design token from :root so the map stays in sync with tokens.css. */
const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/**
 * Minimal dark globe style on OpenFreeMap vector tiles (OpenMapTiles schema):
 * land, water, faint borders — no labels. See docs/DESIGN.md → Map / globe.
 */
export function createGlobeStyle(): StyleSpecification {
  const bg = token('--color-bg')
  const land = token('--color-land')
  const muted = token('--color-text-muted')

  return {
    version: 8,
    projection: { type: 'globe' },
    sky: {
      'sky-color': bg,
      'horizon-color': '#1d2a4d',
      'fog-color': bg,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.6, 5, 0.2, 7, 0],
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
        paint: { 'line-color': muted, 'line-opacity': 0.25, 'line-width': 0.6 },
      },
    ],
  }
}
