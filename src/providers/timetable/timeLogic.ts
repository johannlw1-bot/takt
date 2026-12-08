import type { MotisItinerary } from '../../api/transitous'
import { transitLegs } from '../../lib/itinerary'

/**
 * MOTIS answers a date outside its loaded timetables with HTTP 400 and
 * "query time … is outside of loaded timetable window [2026-11-07 00:00, 2027-12-08 00:00[".
 * Returns the window as ISO dates ("2026-11-07"), or null for other errors.
 */
export function parseWindowError(body: string): { from: string; to: string } | null | undefined {
  if (!/outside of loaded timetable window/i.test(body)) return null
  const m = body.match(/\[(\d{4}-\d{2}-\d{2})[^,]*,\s*(\d{4}-\d{2}-\d{2})/)
  return m ? { from: m[1], to: m[2] } : undefined
}

/** Calendar day ("YYYY-MM-DD") of an instant in a time zone. */
export function localDay(iso: string, tz?: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}

/** Is the connection on the asked-for day? Departure day for "Abfahrt um", arrival day for "Ankunft um". */
export function onRequestedDay(it: MotisItinerary, date: string, arriveBy: boolean, tz?: string): boolean {
  return localDay(arriveBy ? it.endTime : it.startTime, tz) === date
}

const signature = (it: MotisItinerary) =>
  transitLegs(it)
    .map((l) => `${l.startTime}|${l.endTime}|${l.from.name}|${l.to.name}|${l.displayName ?? ''}`)
    .join('>')

/**
 * Combine pages ("Früher" adds before, "Später" after): no connection twice, only ones with a
 * public transport leg, sorted by departure.
 */
export function mergeItineraries(current: MotisItinerary[], page: MotisItinerary[]): MotisItinerary[] {
  const seen = new Set<string>()
  return [...current, ...page]
    .filter((it) => transitLegs(it).length > 0)
    .filter((it) => {
      const key = signature(it)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime))
}
