import type { Station, Trip } from '../types/transit'
import { zonedParts } from './timezone'

/** Trips per station-local day ("2026-03-02" → 2) in one year. */
export function rideDays(trips: Trip[], stations: Map<string, Station>, year: number): Map<string, number> {
  const days = new Map<string, number>()
  for (const trip of trips) {
    const { date } = zonedParts(trip.departure, stations.get(trip.originId)?.tz)
    if (date.startsWith(`${year}-`)) days.set(date, (days.get(date) ?? 0) + 1)
  }
  return days
}

/** The cells of one month, Monday first: null for the blanks before the 1st. */
export function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month, 1))
  const blanks = (first.getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const pad = (n: number) => String(n).padStart(2, '0')
  return [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, d) => `${year}-${pad(month + 1)}-${pad(d + 1)}`),
  ]
}
