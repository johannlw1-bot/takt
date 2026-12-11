import { stationToCandidate } from '../providers/stops/localStops'
import type { StopCandidate } from '../providers/types'
import type { Station, Trip } from '../types/transit'

type Stops = { from: StopCandidate; to: StopCandidate } | null

/** The trip's stops as search candidates; `back` swaps them (null if a station is unknown). */
export function tripStops(trip: Trip, stations: Map<string, Station>, back = false): Stops {
  return back ? routeStops(trip.destinationId, trip.originId, stations) : routeStops(trip.originId, trip.destinationId, stations)
}

/** Two stations as search candidates (null if one is unknown). */
export function routeStops(fromId: string, toId: string, stations: Map<string, Station>): Stops {
  const from = stations.get(fromId)
  const to = stations.get(toId)
  return from && to ? { from: stationToCandidate(from), to: stationToCandidate(to) } : null
}

/** The way back: from the trip's destination to its origin. */
export const returnStops = (trip: Trip, stations: Map<string, Station>) => tripStops(trip, stations, true)
