import type { Station, Trip } from '../types/transit'
import { realTrips } from './stats'
import { zonedParts } from './timezone'
import { tripFigures } from './tripFigures'

/** One personal best, with the trip (or day) that set it. */
export type PersonalRecord =
  | { kind: 'longest'; trip: Trip; km: number }
  | { kind: 'longestTime'; trip: Trip; minutes: number }
  | { kind: 'earliest'; trip: Trip; time: string }
  | { kind: 'latest'; trip: Trip; time: string }
  | { kind: 'busiestDay'; date: string; tz?: string; count: number }
  | { kind: 'bestMonth'; month: string; km: number; count: number }
  | { kind: 'longestPause'; days: number; from: Trip; to: Trip }

/** A pause shorter than a week is no record worth naming. */
const MIN_PAUSE_DAYS = 7

/** The day turns at 03:00: a 00:40 night bus is late, not early. */
const DAY_STARTS_AT = 3 * 60

const clockMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return (h * 60 + m - DAY_STARTS_AT + 1440) % 1440
}

/**
 * Personal bests over all real trips: furthest and longest ride, earliest and latest departure
 * (station-local time), the day with the most trips. Needs at least two trips to mean anything.
 */
export function personalRecords(trips: Trip[], stations: Map<string, Station>): PersonalRecord[] {
  const real = realTrips(trips)
  if (real.length < 2) return []
  const records: PersonalRecord[] = []
  const figures = real.map((trip) => ({ trip, ...tripFigures(trip, stations) }))

  const furthest = figures.reduce((a, b) => (b.km > a.km ? b : a))
  if (furthest.km > 0) records.push({ kind: 'longest', trip: furthest.trip, km: furthest.km })
  const slowest = figures.reduce((a, b) => (b.minutes > a.minutes ? b : a))
  if (slowest.minutes > 0) records.push({ kind: 'longestTime', trip: slowest.trip, minutes: slowest.minutes })

  const local = real.map((trip) => ({ trip, ...zonedParts(trip.departure, stations.get(trip.originId)?.tz) }))
  const byClock = [...local].sort((a, b) => clockMinutes(a.time) - clockMinutes(b.time))
  records.push({ kind: 'earliest', trip: byClock[0].trip, time: byClock[0].time })
  const last = byClock[byClock.length - 1]
  if (last.trip !== byClock[0].trip) records.push({ kind: 'latest', trip: last.trip, time: last.time })

  const days = new Map<string, { count: number; tz?: string }>()
  for (const d of local) {
    const day = days.get(d.date) ?? { count: 0, tz: stations.get(d.trip.originId)?.tz }
    days.set(d.date, { ...day, count: day.count + 1 })
  }
  // The earliest day wins a tie: the record was set then.
  const [date, day] = [...days.entries()].sort(([a, x], [b, y]) => y.count - x.count || a.localeCompare(b))[0]
  if (day.count > 1) records.push({ kind: 'busiestDay', date, tz: day.tz, count: day.count })

  // The month with the most distance ("2026-11"), once there are at least two to compare.
  const months = new Map<string, { km: number; count: number }>()
  local.forEach((d, i) => {
    const key = d.date.slice(0, 7)
    const month = months.get(key) ?? { km: 0, count: 0 }
    months.set(key, { km: month.km + figures[i].km, count: month.count + 1 })
  })
  if (months.size > 1) {
    const [month, best] = [...months.entries()].sort(([a, x], [b, y]) => y.km - x.km || a.localeCompare(b))[0]
    if (best.km > 0) records.push({ kind: 'bestMonth', month, km: best.km, count: best.count })
  }

  // The longest stretch without a trip, in whole local days between two trips (a week at least).
  const byDate = [...local].sort((a, b) => a.trip.departure.localeCompare(b.trip.departure))
  let pause: { days: number; from: Trip; to: Trip } | undefined
  for (let i = 1; i < byDate.length; i++) {
    const days = Math.round((Date.parse(byDate[i].date) - Date.parse(byDate[i - 1].date)) / 86_400_000) - 1
    if (!pause || days > pause.days) pause = { days, from: byDate[i - 1].trip, to: byDate[i].trip }
  }
  if (pause && pause.days >= MIN_PAUSE_DAYS) records.push({ kind: 'longestPause', ...pause })
  return records
}
