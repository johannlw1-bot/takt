import type { Station, TransportMode, Trip } from '../types/transit'
import { realTrips } from './stats'

/** A "first time": the first trip, the first ride by each mode, the first time in each country. */
export type First =
  | { kind: 'trip'; at: string; tripId?: number; station?: Station }
  | { kind: 'mode'; at: string; tripId?: number; mode: TransportMode; station?: Station }
  | { kind: 'country'; at: string; tripId?: number; country: string; station?: Station }

/**
 * Every first time, oldest first. The home country's first visit is the first trip itself, so it
 * isn't listed again; the first mode of the first trip neither.
 */
export function firstTimes(trips: Trip[], stations: Map<string, Station>): First[] {
  const sorted = realTrips(trips).sort((a, b) => a.departure.localeCompare(b.departure))
  const firsts: First[] = []
  const modes = new Set<TransportMode>()
  const countries = new Set<string>()
  sorted.forEach((trip, index) => {
    if (index === 0) firsts.push({ kind: 'trip', at: trip.departure, tripId: trip.id, station: stations.get(trip.originId) })
    for (const leg of trip.legs) {
      const from = stations.get(leg.fromId)
      if (!modes.has(leg.mode)) {
        modes.add(leg.mode)
        if (index > 0) firsts.push({ kind: 'mode', at: leg.departure, tripId: trip.id, mode: leg.mode, station: from })
      }
      for (const station of [from, stations.get(leg.toId)]) {
        const country = station?.country?.toUpperCase()
        if (!country || countries.has(country)) continue
        countries.add(country)
        if (index > 0 || countries.size > 1) firsts.push({ kind: 'country', at: leg.departure, tripId: trip.id, country, station })
      }
    }
  })
  return firsts
}
