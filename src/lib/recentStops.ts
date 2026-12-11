import type { Station, Trip } from '../types/transit'
import { realTrips } from './stats'

/**
 * The stations you got on or off at, most recently used first (ties: more often first), for the
 * empty search field. Stations of demo trips never count.
 */
export function recentStations(trips: Trip[], stations: Map<string, Station>, limit = 5): Station[] {
  const used = new Map<string, { last: string; count: number }>()
  for (const trip of realTrips(trips)) {
    for (const leg of trip.legs) {
      for (const [id, at] of [[leg.fromId, leg.departure], [leg.toId, leg.arrival ?? leg.departure]] as const) {
        const u = used.get(id) ?? { last: '', count: 0 }
        used.set(id, { last: at > u.last ? at : u.last, count: u.count + 1 })
      }
    }
  }
  return [...used.entries()]
    .filter(([id]) => stations.has(id))
    .sort(([, a], [, b]) => Date.parse(b.last) - Date.parse(a.last) || b.count - a.count)
    .slice(0, limit)
    .map(([id]) => stations.get(id)!)
}
