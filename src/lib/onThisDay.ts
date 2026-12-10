import type { Station, Trip } from '../types/transit'
import { realTrips } from './stats'

/** Calendar day of an instant in a time zone: "2026-12-11". */
function dayIn(iso: string | Date, tz?: string): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
  } catch {
    return date.toISOString().slice(0, 10)
  }
}

/**
 * "Heute vor einem Jahr": the trips made on today's calendar day in the most recent earlier year
 * that has any (each trip's day in its own local time), and how many years ago that was.
 */
export function onThisDay(trips: Trip[], stations: Map<string, Station>, today: Date): { yearsAgo: number; trips: Trip[] } | null {
  const now = dayIn(today)
  const [year, monthDay] = [Number(now.slice(0, 4)), now.slice(5)]
  const byYear = new Map<number, Trip[]>()
  for (const trip of realTrips(trips)) {
    const day = dayIn(trip.departure, stations.get(trip.originId)?.tz)
    const y = Number(day.slice(0, 4))
    if (day.slice(5) !== monthDay || y >= year) continue
    byYear.set(y, [...(byYear.get(y) ?? []), trip])
  }
  if (byYear.size === 0) return null
  const latest = Math.max(...byYear.keys())
  return { yearsAgo: year - latest, trips: byYear.get(latest)!.sort((a, b) => a.departure.localeCompare(b.departure)) }
}
