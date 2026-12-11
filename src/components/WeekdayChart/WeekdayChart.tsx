import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { dateLocale } from '../../lib/format'
import { localWeekday, type StationIndex } from '../../lib/stats'
import type { Trip } from '../../types/transit'
import { TripList } from '../TripList/TripList'
import './WeekdayChart.css'

/** 2024-01-01 was a Monday: Jan 1–7 give the weekday names, Monday first. */
const MONDAY_FIRST = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)))
/** Trips listed under a picked weekday, newest first. */
const LIST_LIMIT = 10
/** Fewer trips say nothing about habits: no "busiest day" line. */
const MIN_FOR_BUSIEST = 3
/** More days than this sharing the top is no habit: "spread over the week" instead. */
const MAX_TOP_DAYS = 2

interface WeekdayChartProps {
  counts: number[]
  /** The trips counted, to list a picked day's. */
  trips: Trip[]
  stations: StationIndex
  onOpenTrip: (tripId: number) => void
}

/** Trips per weekday as seven small bars; the busiest day is highlighted. A tap lists that day's trips. */
export function WeekdayChart({ counts, trips, stations, onOpenTrip }: WeekdayChartProps) {
  const { t, locale } = useI18n()
  const [picked, setPicked] = useState<number | null>(null)
  const short = new Intl.DateTimeFormat(dateLocale(locale), { weekday: 'short', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(dateLocale(locale), { weekday: 'long', timeZone: 'UTC' })
  const max = Math.max(...counts, 1)
  const total = counts.reduce((a, b) => a + b, 0)
  const topDays = counts.flatMap((count, i) => (count === max ? [i] : []))
  const dayTrips = useMemo(
    () =>
      picked == null
        ? []
        : trips
            .filter((trip) => localWeekday(trip.departure, stations.get(trip.originId)?.tz) === picked)
            .sort((a, b) => b.departure.localeCompare(a.departure)),
    [picked, trips, stations],
  )

  return (
    <>
      <ol className="weekday-chart">
        {counts.map((count, i) => (
          <li key={i} className={`weekday-chart__day${count === max && count > 0 ? ' weekday-chart__day--top' : ''}`}>
            <button
              type="button"
              className="weekday-chart__pick"
              aria-pressed={picked === i}
              aria-label={`${long.format(MONDAY_FIRST[i])}: ${count}`}
              disabled={count === 0}
              onClick={() => setPicked(picked === i ? null : i)}
            >
              <span className="weekday-chart__column" aria-hidden="true">
                <span className="weekday-chart__count">{count || ''}</span>
                <span className="weekday-chart__bar" style={{ height: `${(count / max) * 100}%` }} />
              </span>
              <span className="weekday-chart__label" aria-hidden="true">
                {short.format(MONDAY_FIRST[i]).replace('.', '').slice(0, 2)}
              </span>
            </button>
          </li>
        ))}
      </ol>
      {picked == null && total >= MIN_FOR_BUSIEST && (
        <p className="weekday-chart__busiest">
          {topDays.length > MAX_TOP_DAYS
            ? t('weekday.even')
            : t('weekday.busiest').replace('{days}', new Intl.ListFormat(dateLocale(locale), { type: 'conjunction' }).format(topDays.map((i) => long.format(MONDAY_FIRST[i]))))}
        </p>
      )}
      {picked != null && dayTrips.length > 0 && (
        <div className="weekday-chart__trips">
          <p className="weekday-chart__trips-title">
            {(dayTrips.length > LIST_LIMIT ? t('weekday.latest') : t('weekday.all'))
              .replace('{day}', long.format(MONDAY_FIRST[picked]))
              .replace('{shown}', String(LIST_LIMIT))
              .replace('{count}', String(dayTrips.length))}
          </p>
          <TripList trips={dayTrips.slice(0, LIST_LIMIT)} stations={stations} onSelect={onOpenTrip} />
        </div>
      )}
    </>
  )
}
