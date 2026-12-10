import type { MotisItinerary, MotisLeg, MotisPlace } from '../api/transitous'
import type { StopCandidate } from '../providers/types'
import type { Leg, Station, Stop, Trip } from '../types/transit'
import { haversineKm, lineLengthKm } from './geo'
import { fromMotisMode } from './modes'
import { decodePolyline } from './polyline'

/** MOTIS mode → Transitly category (null: not a transit leg). The mapping lives in lib/modes.ts. */
export const toTransportMode = fromMotisMode

export const legLine = (leg: MotisLeg) => leg.displayName ?? leg.routeShortName ?? leg.tripShortName

export const transitLegs = (it: MotisItinerary) => it.legs.filter((l) => toTransportMode(l.mode) !== null)

export const placeId = (p: MotisPlace) => p.parentId ?? p.stopId ?? `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`

const toStop = (p: MotisPlace, id = p.stopId ?? placeId(p)): Stop => ({
  id,
  name: p.name,
  lat: p.lat,
  lon: p.lon,
  arrival: p.arrival,
  departure: p.departure,
  tz: p.tz,
})

/**
 * Every stop of a leg in travel order: where you get on, the stops in between, where you get off.
 * The ends carry the station ids (and names) the trip uses, so they line up with its stations.
 */
export function legStops(l: MotisLeg, from: Station, to: Station): Stop[] {
  return [
    { ...toStop(l.from, from.id), name: from.name, arrival: undefined, departure: l.startTime },
    ...(l.intermediateStops ?? []).map((p) => toStop(p)),
    { ...toStop(l.to, to.id), name: to.name, arrival: l.endTime, departure: undefined },
  ]
}

/** Within this distance the stop the user picked is the stop the timetable means. */
const KNOWN_STOP_KM = 0.3

function toStation(place: MotisPlace, known: StopCandidate[]): Station {
  const id = placeId(place)
  const match =
    known.find((m) => [m.id, m.transitousId].includes(id) || (place.stopId && m.transitousId === place.stopId)) ??
    known.find((m) => haversineKm([m.lon, m.lat], [place.lon, place.lat]) < KNOWN_STOP_KM)
  return {
    // The timetable's id, so the trip lines up with later queries; name and place as the user picked them.
    id,
    name: match?.name ?? place.name,
    city: match?.city,
    country: match?.country,
    tz: place.tz ?? match?.tz,
    lat: match?.lat ?? place.lat,
    lon: match?.lon ?? place.lon,
  }
}

/**
 * Turn a chosen itinerary into a trip plus the stations it touches.
 * Geometry is decoded and kept at full resolution, so lines follow the track at street level.
 */
export function itineraryToTrip(it: MotisItinerary, known: StopCandidate[]): { trip: Trip; stations: Station[] } {
  const stations = new Map<string, Station>()
  const legs: Leg[] = transitLegs(it).map((l) => {
    const from = toStation(l.from, known)
    const to = toStation(l.to, known)
    stations.set(from.id, from)
    stations.set(to.id, to)
    const full = l.legGeometry ? decodePolyline(l.legGeometry.points, l.legGeometry.precision) : undefined
    return {
      mode: toTransportMode(l.mode)!,
      line: legLine(l),
      headsign: l.headsign,
      operator: l.agencyName,
      fromId: from.id,
      toId: to.id,
      departure: l.startTime,
      arrival: l.endTime,
      // Full resolution: the line must follow the track, also at street level.
      geometry: full && full.length > 1 ? full : undefined,
      distanceKm: full && full.length > 1 ? Math.round(lineLengthKm(full) * 10) / 10 : undefined,
      stops: legStops(l, from, to),
      geometrySource: full && full.length > 1 ? ('timetable' as const) : undefined,
      detailed: true,
      tripId: l.tripId,
    }
  })

  const longest = legs.reduce((a, b) => ((b.distanceKm ?? 0) > (a.distanceKm ?? 0) ? b : a), legs[0])
  const totalKm = legs.reduce((sum, l) => sum + (l.distanceKm ?? 0), 0)
  const trip: Trip = {
    mode: longest.mode,
    line: legs.map((l) => l.line).filter(Boolean).join(' › ') || undefined,
    originId: legs[0].fromId,
    destinationId: legs[legs.length - 1].toId,
    departure: legs[0].departure,
    arrival: legs[legs.length - 1].arrival,
    distanceKm: totalKm > 0 ? Math.round(totalKm) : undefined,
    transfers: legs.length - 1,
    legs,
    source: 'transitous',
    createdAt: new Date().toISOString(),
  }
  return { trip, stations: [...stations.values()] }
}

/** Station record for a picked stop (used for manual trips). */
export function stopToStation(stop: StopCandidate): Station {
  return {
    id: stop.transitousId ?? stop.id,
    name: stop.name,
    city: stop.city,
    country: stop.country,
    // Without a known zone (offline, OSM-only), times are taken as the device's local time.
    tz: stop.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    lat: stop.lat,
    lon: stop.lon,
  }
}
