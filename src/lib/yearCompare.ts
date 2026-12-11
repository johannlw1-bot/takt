import type { Trip } from '../types/transit'
import { computeStats, filterByPeriod, type StationIndex } from './stats'

export interface YearCompare {
  year: number
  km: number
  trips: number
  /** Only the part of that year up to today's date (when comparing the running year). */
  toDate: boolean
}

/**
 * The year before, for a fair look back: while a year is still running, the year before only up to
 * the same day; a finished year against the whole year before. Null when that year has no trips.
 */
export function yearCompare(trips: Trip[], stations: StationIndex, year: number, now = new Date()): YearCompare | null {
  let prev = filterByPeriod(trips, stations, year - 1)
  if (prev.length === 0) return null
  const toDate = year === now.getFullYear()
  if (toDate) {
    const cutoff = new Date(now)
    cutoff.setFullYear(year - 1)
    prev = prev.filter((t) => Date.parse(t.departure) <= cutoff.getTime())
  }
  const { km, trips: count } = computeStats(prev, stations).summary
  return { year: year - 1, km, trips: count, toDate }
}
