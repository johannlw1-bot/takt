import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import type { LonLat } from '../../types/transit'
import { readTokens } from '../../lib/tokens'
import type { Theme } from '../../settings/useTheme'
import { LINE_LAYERS } from '../TripMap/tripLayers'

const SOURCE = 'replay'
const LAYERS = ['replay-line', 'replay-dot'] as const
/** The whole trip stays visible, faint, while the ridden part is drawn over it. */
const FADED = 0.25

/** Draw (or update) the ridden line and the dot. Adds the layers when missing (e.g. after a theme change). */
export function drawReplay(map: MapLibreMap, theme: Theme, drawn: LonLat[], dot: LonLat) {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { kind: 'line' }, geometry: { type: 'LineString', coordinates: drawn } },
      { type: 'Feature', properties: { kind: 'dot' }, geometry: { type: 'Point', coordinates: dot } },
    ],
  }
  const source = map.getSource<GeoJSONSource>(SOURCE)
  if (source) return source.setData(data)
  const c = readTokens(['--color-text', '--color-surface'], theme)
  map.addSource(SOURCE, { type: 'geojson', data })
  // Under the stop dots and names, so the labels stay readable.
  const below = map.getLayer('trip-stop') ? 'trip-stop' : undefined
  map.addLayer({
    id: 'replay-line',
    type: 'line',
    source: SOURCE,
    filter: ['==', ['get', 'kind'], 'line'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': c['--color-text'], 'line-width': 4 },
  }, below)
  map.addLayer({
    id: 'replay-dot',
    type: 'circle',
    source: SOURCE,
    filter: ['==', ['get', 'kind'], 'dot'],
    paint: { 'circle-radius': 7, 'circle-color': c['--color-text'], 'circle-stroke-color': c['--color-surface'], 'circle-stroke-width': 2.5 },
  }, map.getLayer('trip-label') ? 'trip-label' : undefined)
  // Fade on top of whatever the focus set (other trips stay hidden), and remember it for later.
  const before: Record<string, unknown> = {}
  for (const id of LINE_LAYERS) {
    if (!map.getLayer(id)) continue
    const value = (map.getPaintProperty(id, 'line-opacity') ?? 1) as number | ExpressionSpecification
    before[id] = value
    map.setPaintProperty(id, 'line-opacity', ['*', FADED, value])
  }
  saved.set(map, before)
}

const saved = new WeakMap<MapLibreMap, Record<string, unknown>>()

/** Remove the replay and give the trip its full line back. */
export function clearReplay(map: MapLibreMap) {
  for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id)
  if (map.getSource(SOURCE)) map.removeSource(SOURCE)
  const before = saved.get(map)
  saved.delete(map)
  if (before) for (const [id, value] of Object.entries(before)) if (map.getLayer(id)) map.setPaintProperty(id, 'line-opacity', value)
}
