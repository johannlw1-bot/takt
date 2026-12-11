import { stationToCandidate } from '../providers/stops/localStops'
import type { StopCandidate } from '../providers/types'
import type { Station, Trip } from '../types/transit'

type Stops = { from: StopCandidate; to: StopCandidate } | null

/** The trip's stops as search candidates; `back` swaps them (null if a station is unknown). */
export function tripStops(trip: Trip, stations: Map<string, Station>, back = false): Stops {
  const from = stations.get(back ? trip.destinationId : trip.originId)
  const to = stations.get(back ? trip.originId : trip.destinationId)
  return from && to ? { from: stationToCandidate(from), to: stationToCandidate(to) } : null
}

/** The way back: from the trip's destination to its origin. */
export const returnStops = (trip: Trip, stations: Map<string, Station>) => tripStops(trip, stations, true)
