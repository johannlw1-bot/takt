import type { MotisItinerary, MotisPlace } from '../api/transitous'
import type { Station, Trip } from '../types/transit'
import { haversineKm, lineLengthKm } from './geo'
import { legLine, legStops, placeId, toTransportMode, transitLegs } from './itinerary'
import { decodePolyline } from './polyline'

/** A stop "is" a station when the ids match or they are a short walk apart (platform vs. station). */
const SAME_STOP_KM = 0.4

export function isSameStop(station: Station, place: MotisPlace): boolean {
  if ([placeId(place), place.stopId, place.parentId].includes(station.id)) return true
  return haversineKm([station.lon, station.lat], [place.lon, place.lat]) <= SAME_STOP_KM
}

/**
 * The connection that is this trip: same stops and modes leg by leg, departing within `toleranceMin`
 * of each leg's departure. The closest in time wins; null when none fits.
 */
export function matchItinerary(
  trip: Trip,
  itineraries: MotisItinerary[],
  stations: Map<string, Station>,
  toleranceMin: number,
): MotisItinerary | null {
  let best: { it: MotisItinerary; offset: number } | null = null
  for (const it of itineraries) {
    const legs = transitLegs(it)
    if (legs.length !== trip.legs.length) continue
    let offset = 0
    const fits = trip.legs.every((leg, i) => {
      const from = stations.get(leg.fromId)
      const to = stations.get(leg.toId)
      const l = legs[i]
      const minutes = Math.abs(Date.parse(l.startTime) - Date.parse(leg.departure)) / 60_000
      offset += minutes
      return from && to && toTransportMode(l.mode) === leg.mode && isSameStop(from, l.from) && isSameStop(to, l.to) && minutes <= toleranceMin
    })
    if (fits && (!best || offset < best.offset)) best = { it, offset }
  }
  return best?.it ?? null
}

/**
 * The trip completed from a matching connection: stops, real route, distance and trip id per leg.
 * The trip keeps its own stations (ids) and line. Manual trips take the timetable's times, since
 * entered times are usually rounded.
 */
export function mergeDetails(trip: Trip, it: MotisItinerary, stations: Map<string, Station>): Trip {
  const motisLegs = transitLegs(it)
  const takeTimes = trip.source === 'manual'
  const legs = trip.legs.map((leg, i) => {
    const l = motisLegs[i]
    const full = l.legGeometry ? decodePolyline(l.legGeometry.points, l.legGeometry.precision) : undefined
    const hasRoute = full && full.length > 1
    return {
      ...leg,
      line: leg.line ?? legLine(l),
      headsign: leg.headsign ?? l.headsign,
      operator: leg.operator ?? l.agencyName,
      departure: takeTimes ? l.startTime : leg.departure,
      arrival: takeTimes ? l.endTime : leg.arrival,
      geometry: hasRoute ? full : leg.geometry,
      geometrySource: hasRoute ? ('timetable' as const) : leg.geometrySource,
      distanceKm: hasRoute ? Math.round(lineLengthKm(full) * 10) / 10 : leg.distanceKm,
      stops: legStops(l, stations.get(leg.fromId)!, stations.get(leg.toId)!),
      detailed: true,
      tripId: l.tripId,
    }
  })
  const km = legs.reduce((sum, l) => sum + (l.distanceKm ?? 0), 0)
  return {
    ...trip,
    legs,
    line: trip.line ?? (legs.map((l) => l.line).filter(Boolean).join(' › ') || undefined),
    departure: legs[0].departure,
    arrival: legs[legs.length - 1].arrival,
    distanceKm: km > 0 ? Math.round(km) : trip.distanceKm,
  }
}
