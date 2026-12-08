import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl'

/** Dim every route except the selected one (null = all fully visible). */
export function highlightTrip(map: MapLibreMap, tripId: number | null) {
  const selected: ExpressionSpecification | boolean = tripId == null ? true : ['==', ['get', 'tripId'], tripId]
  map.setPaintProperty('trip-core', 'line-opacity', ['case', selected, 1, 0.3])
  map.setPaintProperty('trip-core-dashed', 'line-opacity', ['case', selected, 1, 0.3])
  // `zoom` must stay the top-level interpolate input, so the case goes inside each stop.
  map.setPaintProperty('trip-glow', 'line-opacity', [
    'interpolate', ['linear'], ['zoom'], 0, ['case', selected, 0.6, 0.1], 6, ['case', selected, 0.4, 0.1],
  ])
}
