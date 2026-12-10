import type { Ride, StationIndex } from './stats'

/** A ride on the 24-hour clock, in minutes after local midnight at the departure stop. */
export interface DayArc {
  start: number
  /** May exceed 1440 when the ride goes past midnight; at least `start` + a few minutes. */
  end: number
}

/** The kind of rider, by when most rides start. */
export type Chronotype = 'early' | 'morning' | 'midday' | 'evening' | 'night'

const MINUTES_PER_DAY = 24 * 60
/** A ride without a known arrival still shows as a short mark. */
const MIN_ARC_MINUTES = 12

const minuteFormats = new Map<string, Intl.DateTimeFormat>()

/** Minutes after local midnight of an instant in `tz` (device zone without one). */
export function minuteOfDay(iso: string, tz?: string): number {
  const key = tz ?? ''
  let format = minuteFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz })
    minuteFormats.set(key, format)
  }
  const [h, m] = format.format(new Date(iso)).split(':').map(Number)
  return h * 60 + m
}

/** Every ride as an arc from departure to arrival, on the departure stop's clock. */
export function dayArcs(rides: Ride[], stations: StationIndex): DayArc[] {
  return rides.flatMap(({ legs }) => {
    const first = legs[0]
    const last = legs[legs.length - 1]
    if (!Number.isFinite(Date.parse(first.departure))) return []
    const start = minuteOfDay(first.departure, stations.get(first.fromId)?.tz)
    const arrival = last.arrival ? Date.parse(last.arrival) : NaN
    const duration = Number.isFinite(arrival) ? (arrival - Date.parse(first.departure)) / 60_000 : 0
    // Longer than a day (or nonsense): the clock can only show one turn.
    const length = Math.min(Math.max(duration, MIN_ARC_MINUTES), MINUTES_PER_DAY - 1)
    return [{ start, end: start + length }]
  })
}

/** Which part of the day most rides start in; null without rides. Ties go to the earlier part. */
export function chronotype(arcs: DayArc[]): Chronotype | null {
  if (arcs.length === 0) return null
  const counts: Record<Chronotype, number> = { early: 0, morning: 0, midday: 0, evening: 0, night: 0 }
  for (const { start } of arcs) counts[partOfDay(start)]++
  const order: Chronotype[] = ['early', 'morning', 'midday', 'evening', 'night']
  return order.reduce((best, part) => (counts[part] > counts[best] ? part : best), order[0])
}

/** Night 22–4, early 4–7, morning 7–11, midday 11–17, evening 17–22. */
export function partOfDay(minute: number): Chronotype {
  const h = Math.floor(minute / 60) % 24
  if (h >= 22 || h < 4) return 'night'
  if (h < 7) return 'early'
  if (h < 11) return 'morning'
  if (h < 17) return 'midday'
  return 'evening'
}
