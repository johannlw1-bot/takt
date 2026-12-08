import type { StopCandidate } from '../providers/types'
import type { Station, TransportMode, Trip } from '../types/transit'
import { haversineKm } from './geo'
import { stopToStation } from './itinerary'
import { zonedToUtcIso } from './timezone'

export interface ManualTripInput {
  from: StopCandidate
  to: StopCandidate
  mode: TransportMode
  date: string
  departureTime: string
  arrivalTime?: string
  line?: string
}

/**
 * Build a trip from manual input. Without real track geometry the route is drawn as a dashed arc
 * and the distance is the straight-line (great-circle) distance between the stations.
 */
export function buildManualTrip(input: ManualTripInput): { trip: Trip; stations: Station[] } {
  const from = stopToStation(input.from)
  const to = stopToStation(input.to)
  const departure = zonedToUtcIso(input.date, input.departureTime, from.tz)
  let arrival = input.arrivalTime ? zonedToUtcIso(input.date, input.arrivalTime, to.tz) : undefined
  // Arrival before departure means the trip ran past midnight.
  if (arrival && arrival < departure) arrival = new Date(Date.parse(arrival) + 86_400_000).toISOString()
  const distanceKm = Math.round(haversineKm([from.lon, from.lat], [to.lon, to.lat]))
  const line = input.line?.trim() || undefined

  const trip: Trip = {
    mode: input.mode,
    line,
    originId: from.id,
    destinationId: to.id,
    departure,
    arrival,
    distanceKm,
    transfers: 0,
    legs: [
      {
        mode: input.mode,
        line,
        fromId: from.id,
        toId: to.id,
        departure,
        arrival,
        distanceKm,
        // Only the ends are known; the stops in between come from a matching Transitous connection.
        stops: [
          { id: from.id, name: from.name, lat: from.lat, lon: from.lon, tz: from.tz, departure },
          { id: to.id, name: to.name, lat: to.lat, lon: to.lon, tz: to.tz, arrival },
        ],
      },
    ],
    source: 'manual',
    createdAt: new Date().toISOString(),
  }
  return { trip, stations: [from, to] }
}
