import type { LonLat, Station, Trip } from '../types/transit'
import { chronotype, dayArcs, type Chronotype, type DayArc } from './dayClock'
import { computeStats, filterByPeriod, realTrips, type Stats } from './stats'
import { tripPoints } from './tripGeometry'

/** Everything the year in review shows, for one calendar year. */
export interface WrappedYear {
  year: number
  stats: Stats
  /** One track per trip, for the map slide. */
  tracks: LonLat[][]
  arcs: DayArc[]
  type: Chronotype | null
  /** Busiest weekday, 0 = Monday; null without trips. */
  busiestWeekday: number | null
}

/** The year in review, or null when there were no (real) trips that year. */
export function wrappedYear(trips: Trip[], stations: Map<string, Station>, year: number): WrappedYear | null {
  const yearTrips = filterByPeriod(realTrips(trips), stations, year)
  if (yearTrips.length === 0) return null
  const stats = computeStats(yearTrips, stations)
  const arcs = dayArcs(stats.rides, stations)
  const max = Math.max(...stats.weekdays)
  return {
    year,
    stats,
    tracks: yearTrips.map((trip) => tripPoints(trip, stations)).filter((track) => track.length > 1),
    arcs,
    type: chronotype(arcs),
    busiestWeekday: max > 0 ? stats.weekdays.indexOf(max) : null,
  }
}
