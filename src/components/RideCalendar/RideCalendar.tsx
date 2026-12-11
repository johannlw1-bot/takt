import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { dateLocale, dayMonthYear } from '../../lib/format'
import { monthCells, rideDays } from '../../lib/rideDays'
import { zonedParts } from '../../lib/timezone'
import type { Station, Trip } from '../../types/transit'
import { TripList } from '../TripList/TripList'
import './RideCalendar.css'

interface RideCalendarProps {
  trips: Trip[]
  stations: Map<string, Station>
  year: number
  onOpenTrip: (tripId: number) => void
}

const MONTHS = Array.from({ length: 12 }, (_, m) => m)
/** 1, 2, 3+ trips a day: three quiet shades of the text color. */
const level = (count: number) => Math.min(count, 3)

/** The year as twelve small month calendars; a filled day is a day you rode. */
export function RideCalendar({ trips, stations, year, onOpenTrip }: RideCalendarProps) {
  const { t, locale } = useI18n()
  const days = useMemo(() => rideDays(trips, stations, year), [trips, stations, year])
  const monthName = new Intl.DateTimeFormat(dateLocale(locale), { month: 'short', timeZone: 'UTC' })
  // A ridden day you tapped: its trips show below the calendar.
  const [picked, setPicked] = useState<string | null>(null)
  const dayTrips = useMemo(
    () =>
      picked
        ? trips
            .filter((trip) => zonedParts(trip.departure, stations.get(trip.originId)?.tz).date === picked)
            .sort((a, b) => a.departure.localeCompare(b.departure))
        : [],
    [picked, trips, stations],
  )
  const label = (d: string) => dayMonthYear(`${d}T12:00:00Z`, locale, 'UTC')

  return (
    <div className="ride-calendar card">
      <p className="ride-calendar__caption">
        {t(days.size === 1 ? 'calendar.days.one' : 'calendar.days.other').replace('{count}', String(days.size)).replace('{year}', String(year))}
      </p>
      <div className="ride-calendar__months">
        {MONTHS.map((m) => {
          const cells = monthCells(year, m)
          const ridden = cells.filter((d) => d && days.has(d)).length
          const name = monthName.format(new Date(Date.UTC(year, m, 1))).replace('.', '')
          return (
            <figure key={m} className="ride-calendar__month" aria-label={`${name}: ${ridden}`} role="group">
              <figcaption className="ride-calendar__name" aria-hidden="true">{name}</figcaption>
              <div className="ride-calendar__grid">
                {cells.map((d, i) => {
                  const count = d ? (days.get(d) ?? 0) : 0
                  const cls = `ride-calendar__day ride-calendar__day--${level(count)}${d === picked ? ' ride-calendar__day--picked' : ''}`
                  if (!d) return <span key={i} />
                  if (!count) return <span key={i} className={cls} aria-hidden="true" />
                  return (
                    <button
                      key={i}
                      type="button"
                      className={cls}
                      aria-label={`${label(d)}: ${count}`}
                      aria-pressed={d === picked}
                      onClick={() => setPicked(d === picked ? null : d)}
                    />
                  )
                })}
              </div>
            </figure>
          )
        })}
      </div>
      {picked && dayTrips.length > 0 && (
        <div className="ride-calendar__day-trips">
          <p className="ride-calendar__day-title">{label(picked)}</p>
          <TripList trips={dayTrips} stations={stations} onSelect={onOpenTrip} />
        </div>
      )}
    </div>
  )
}
