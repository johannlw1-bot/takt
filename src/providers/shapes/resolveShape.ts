import { lineLengthKm } from '../../lib/geo'
import type { GeometrySource, Leg, LonLat, Station, Trip } from '../../types/transit'
import type { RouteShapeProvider } from '../types'
import { osrmCar, straightCableCar, valhallaBus } from './roadShapes'

/**
 * Order of the chain for a leg without a track from the timetable. Rail routing (OpenRailRouting)
 * would go here once a usable instance exists; until then trains, trams and metros fall through
 * to the line through their stops.
 */
export const SHAPE_PROVIDERS: RouteShapeProvider[] = [valhallaBus, osrmCar, straightCableCar]

/** A routed line longer than this × the line through the stops took a wrong turn: not used. */
const MAX_DETOUR = 3

/** The points a leg passes: its stops, or the two stations. */
export function legPoints(leg: Leg, stations: Map<string, Station>): LonLat[] {
  if (leg.stops && leg.stops.length > 1) return leg.stops.map((s) => [s.lon, s.lat])
  const a = stations.get(leg.fromId)
  const b = stations.get(leg.toId)
  return a && b ? [[a.lon, a.lat], [b.lon, b.lat]] : []
}

/** What a leg falls back to without any routed line. */
export const fallbackSource = (leg: Leg): GeometrySource => ((leg.stops?.length ?? 0) > 2 ? 'stops' : 'arc')

/**
 * The fallback chain for one leg: (a) the timetable's track, (b) routing over OpenStreetMap
 * (road for buses; rail once available), (c) the line through the stops, (d) a dashed great circle.
 * Never throws: a failing source just passes on to the next.
 */
export async function resolveLegShape(
  leg: Leg,
  stations: Map<string, Station>,
  signal?: AbortSignal,
  providers: RouteShapeProvider[] = SHAPE_PROVIDERS,
): Promise<Leg> {
  if (leg.geometry && leg.geometry.length > 1) return { ...leg, geometrySource: leg.geometrySource ?? 'timetable' }
  const points = legPoints(leg, stations)
  if (points.length > 1) {
    const direct = lineLengthKm(points)
    for (const provider of providers) {
      if (!provider.supports(leg.mode)) continue
      try {
        const line = await provider.shape(points, leg.mode, signal)
        if (!line) continue
        const km = lineLengthKm(line)
        if (direct > 0 && km > direct * MAX_DETOUR) continue
        const distanceKm = provider.source === 'road' ? Math.round(km * 10) / 10 : leg.distanceKm
        return { ...leg, geometry: line, geometrySource: provider.source, distanceKm }
      } catch (err) {
        if (signal?.aborted) break
        // Offline is expected (the trip is drawn through its stops), not worth a warning.
        if (globalThis.navigator?.onLine === false) continue
        console.warn(`Route shape from ${provider.id} failed`, err)
      }
    }
  }
  return { ...leg, geometrySource: fallbackSource(leg) }
}

/** Every leg through the chain; the trip's distance follows routed legs. */
export async function resolveTripShapes(
  trip: Trip,
  stations: Map<string, Station>,
  signal?: AbortSignal,
  providers?: RouteShapeProvider[],
): Promise<Trip> {
  const legs: Leg[] = []
  for (const leg of trip.legs) legs.push(await resolveLegShape(leg, stations, signal, providers))
  const routed = legs.some((l, i) => l.geometrySource === 'road' && trip.legs[i].geometrySource !== 'road')
  const km = legs.reduce((sum, l) => sum + (l.distanceKm ?? 0), 0)
  return { ...trip, legs, distanceKm: routed && km > 0 ? Math.round(km) : trip.distanceKm }
}

/** Mark where existing geometry comes from, without asking any service (migration, import). */
export function withGeometrySource<T extends Pick<Trip, 'legs'>>(trip: T): T {
  const legs = trip.legs.map((leg) =>
    leg.geometrySource ? leg : { ...leg, geometrySource: leg.geometry && leg.geometry.length > 1 ? ('timetable' as const) : fallbackSource(leg) },
  )
  return { ...trip, legs }
}
