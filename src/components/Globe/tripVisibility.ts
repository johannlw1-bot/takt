import type { ExpressionSpecification, FilterSpecification, Map as MapLibreMap } from 'maplibre-gl'

const tripLayerIds = ['trip-glow', 'trip-core', 'trip-core-dashed']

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

/** Hide one trip from the regular layers (while it is being drawn by the animation). */
export function hideTrip(map: MapLibreMap, tripId: number | null) {
  const base: Record<string, FilterSpecification | undefined> = {
    'trip-glow': undefined,
    'trip-core': ['!', ['get', 'dashed']],
    'trip-core-dashed': ['get', 'dashed'],
  }
  for (const id of tripLayerIds) {
    const filter = base[id]
    if (tripId == null) map.setFilter(id, filter ?? null)
    else {
      const notHidden: FilterSpecification = ['!=', ['get', 'tripId'], tripId]
      map.setFilter(id, filter ? (['all', filter, notHidden] as FilterSpecification) : notHidden)
    }
  }
}
