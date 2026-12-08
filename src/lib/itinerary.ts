import type { GeocodeMatch, MotisItinerary, MotisLeg, MotisPlace } from '../api/transitous'
import { matchCity } from '../api/transitous'
import type { Leg, Station, TransportMode, Trip } from '../types/transit'
import { lineLengthKm, simplify } from './geo'
import { decodePolyline } from './polyline'

/** Map MOTIS modes to takt modes. Walking, cars, planes etc. return null (not a transit leg). */
export function toTransportMode(motisMode: string): TransportMode | null {
  switch (motisMode) {
    case 'HIGHSPEED_RAIL':
    case 'LONG_DISTANCE':
    case 'NIGHT_RAIL':
      return 'long-distance'
    case 'REGIONAL_RAIL':
    case 'REGIONAL_FAST_RAIL':
    case 'RAIL':
      return 'regional'
    case 'SUBURBAN':
    case 'SUBWAY':
    case 'METRO':
      return 'metro'
    case 'TRAM':
      return 'tram'
    case 'BUS':
    case 'COACH':
      return 'bus'
    case 'FERRY':
      return 'ferry'
    case 'CABLE_CAR':
    case 'FUNICULAR':
    case 'AERIAL_LIFT':
    case 'GONDOLA':
      return 'cable-car'
    default:
      return null
  }
}

export const legLine = (leg: MotisLeg) => leg.displayName ?? leg.routeShortName ?? leg.tripShortName

export const transitLegs = (it: MotisItinerary) => it.legs.filter((l) => toTransportMode(l.mode) !== null)

const placeId = (p: MotisPlace) => p.parentId ?? p.stopId ?? `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`

function toStation(place: MotisPlace, known: GeocodeMatch[]): Station {
  const id = placeId(place)
  const match = known.find((m) => m.id === id)
  return {
    id,
    name: match?.name ?? place.name,
    city: match ? matchCity(match) : undefined,
    country: match?.country,
    tz: place.tz ?? match?.tz,
    lat: match?.lat ?? place.lat,
    lon: match?.lon ?? place.lon,
  }
}

/**
 * Turn a chosen itinerary into a trip plus the stations it touches.
 * Geometry is decoded, measured at full resolution, then simplified for storage.
 */
export function itineraryToTrip(it: MotisItinerary, known: GeocodeMatch[]): { trip: Trip; stations: Station[] } {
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
      geometry: full && full.length > 1 ? simplify(full) : undefined,
      distanceKm: full && full.length > 1 ? Math.round(lineLengthKm(full) * 10) / 10 : undefined,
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

/** Station record for a geocode match (used for manual trips). */
export function matchToStation(match: GeocodeMatch): Station {
  return {
    id: match.id,
    name: match.name,
    city: matchCity(match),
    country: match.country,
    tz: match.tz,
    lat: match.lat,
    lon: match.lon,
  }
}
