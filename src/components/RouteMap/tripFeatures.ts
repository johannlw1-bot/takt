import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import { lighten, readToken } from '../../lib/tokens'
import { legPath, tripRecency, visitedStations } from '../../lib/tripGeometry'
import type { Station, Trip } from '../../types/transit'

export interface LegProps {
  tripId: number
  color: string
  core: string
  recency: number
  dashed: boolean
}

/** One line feature per leg, colored by the leg's mode. Older trips get a lower recency (thinner). */
export function legFeatures(trips: Trip[], stations: Map<string, Station>): FeatureCollection<LineString, LegProps> {
  const recency = tripRecency(trips)

  const features: Feature<LineString, LegProps>[] = []
  for (const trip of trips) {
    for (const leg of trip.legs) {
      const route = legPath(leg, stations)
      if (!route || trip.id == null) continue
      const color = readToken(`--mode-${leg.mode}`)
      features.push({
        type: 'Feature',
        properties: {
          tripId: trip.id,
          color,
          core: lighten(color, 0.35),
          recency: recency.get(trip.id) ?? 1,
          dashed: route.dashed,
        },
        geometry: { type: 'LineString', coordinates: route.path },
      })
    }
  }
  return { type: 'FeatureCollection', features }
}

/** Station dots (sized by visit count) with a label: the city name, once per city. */
export function stationFeatures(trips: Trip[], stations: Map<string, Station>): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: visitedStations(trips, stations).map(({ station, visits, label }) => ({
      type: 'Feature',
      properties: { visits, label },
      geometry: { type: 'Point', coordinates: [station.lon, station.lat] },
    })),
  }
}
