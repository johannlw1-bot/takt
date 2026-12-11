import type { Station, Trip } from '../types/transit'
import { realTrips } from './stats'

export interface CollectedStop {
  station: Station
  /** Trips that got on, off or changed here (each trip once). */
  count: number
}

/**
 * Every stop you got on, off or changed at, most used first (then A–Z). Riding through doesn't
 * count: these are the places you were actually at.
 */
export function stopCollection(trips: Trip[], stations: Map<string, Station>): CollectedStop[] {
  const counts = new Map<string, number>()
  for (const trip of realTrips(trips)) {
    const here = new Set(trip.legs.flatMap((leg) => [leg.fromId, leg.toId]))
    for (const id of here) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return [...counts]
    .flatMap(([id, count]) => {
      const station = stations.get(id)
      return station ? [{ station, count }] : []
    })
    .sort((a, b) => b.count - a.count || a.station.name.localeCompare(b.station.name))
}
