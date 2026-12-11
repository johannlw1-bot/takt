import { stationToCandidate } from '../providers/stops/localStops'
import type { StopCandidate } from '../providers/types'
import type { Station, Trip } from '../types/transit'

/** The way back: from the trip's destination to its origin (null if a station is unknown). */
export function returnStops(trip: Trip, stations: Map<string, Station>): { from: StopCandidate; to: StopCandidate } | null {
  const from = stations.get(trip.destinationId)
  const to = stations.get(trip.originId)
  return from && to ? { from: stationToCandidate(from), to: stationToCandidate(to) } : null
}
