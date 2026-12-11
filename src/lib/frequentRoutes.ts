import type { Trip } from '../types/transit'
import { realTrips } from './stats'

export interface FrequentRoute {
  originId: string
  destinationId: string
  count: number
}

/** Routes ridden at least this often count as "yours". */
const MIN_COUNT = 2

/**
 * Your most ridden routes, in their direction (Villach → Wien and Wien → Villach are two), most
 * often first; ties go to the one ridden more recently.
 */
export function frequentRoutes(trips: Trip[], limit = 3): FrequentRoute[] {
  const routes = new Map<string, FrequentRoute & { last: string }>()
  for (const trip of realTrips(trips)) {
    if (trip.originId === trip.destinationId) continue
    const key = `${trip.originId}>${trip.destinationId}`
    const route = routes.get(key) ?? { originId: trip.originId, destinationId: trip.destinationId, count: 0, last: '' }
    route.count += 1
    if (trip.departure > route.last) route.last = trip.departure
    routes.set(key, route)
  }
  return [...routes.values()]
    .filter((r) => r.count >= MIN_COUNT)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map(({ originId, destinationId, count }) => ({ originId, destinationId, count }))
}
