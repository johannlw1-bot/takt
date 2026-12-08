import type { Feature, LineString } from 'geojson'
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import type { LegProps } from './tripFeatures'
import { sliceLine } from './tripFeatures'
import { DRAWING, TRIPS } from './tripLayers'
import { hideTrip } from './tripVisibility'

const DURATION_MS = 1800

/**
 * Draw a trip's route progressively (DESIGN.md → Motion: "new route draws itself").
 * The trip is hidden from the regular layers meanwhile and drawn on a separate source.
 * Returns a cancel function. Skipped with prefers-reduced-motion.
 */
export function animateTripDrawing(map: MapLibreMap, tripId: number): () => void {
  const source = map.getSource<GeoJSONSource>(TRIPS)
  const drawing = map.getSource<GeoJSONSource>(DRAWING)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !source || !drawing) {
    hideTrip(map, null)
    return () => {}
  }

  let frame = 0
  let cancelled = false
  const finish = () => {
    cancelAnimationFrame(frame)
    drawing.setData({ type: 'FeatureCollection', features: [] })
    hideTrip(map, null)
  }

  source.getData().then((data) => {
    if (cancelled) return
    const legs = (data as unknown as { features: Feature<LineString, LegProps>[] }).features.filter(
      (f) => f.properties.tripId === tripId,
    )
    if (!legs.length) return hideTrip(map, null)
    hideTrip(map, tripId)
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min((now - start) / DURATION_MS, 1)
      const eased = 1 - (1 - t) ** 2
      // Legs are drawn one after another, as one continuous journey.
      const progress = eased * legs.length
      drawing.setData({
        type: 'FeatureCollection',
        features: legs
          .map((leg, i) => ({ leg, f: Math.min(Math.max(progress - i, 0), 1) }))
          .filter(({ f }) => f > 0)
          .map(({ leg, f }) => ({ ...leg, geometry: { type: 'LineString', coordinates: sliceLine(leg.geometry.coordinates as [number, number][], f) } })),
      })
      if (t < 1) frame = requestAnimationFrame(step)
      else finish()
    }
    frame = requestAnimationFrame(step)
  })

  return () => {
    cancelled = true
    finish()
  }
}
