import { useMemo } from 'react'
import { useI18n } from '../../i18n/context'
import { monthCells, rideDays } from '../../lib/rideDays'
import type { Station, Trip } from '../../types/transit'
import './RideCalendar.css'

interface RideCalendarProps {
  trips: Trip[]
  stations: Map<string, Station>
  year: number
}

const MONTHS = Array.from({ length: 12 }, (_, m) => m)
/** 1, 2, 3+ trips a day: three quiet shades of the text color. */
const level = (count: number) => Math.min(count, 3)

/** The year as twelve small month calendars; a filled day is a day you rode. */
export function RideCalendar({ trips, stations, year }: RideCalendarProps) {
  const { t, locale } = useI18n()
  const days = useMemo(() => rideDays(trips, stations, year), [trips, stations, year])
  const monthName = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })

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
            <figure key={m} className="ride-calendar__month" aria-label={`${name}: ${ridden}`}>
              <figcaption className="ride-calendar__name" aria-hidden="true">{name}</figcaption>
              <div className="ride-calendar__grid" aria-hidden="true">
                {cells.map((d, i) =>
                  d ? <span key={i} className={`ride-calendar__day ride-calendar__day--${level(days.get(d) ?? 0)}`} /> : <span key={i} />,
                )}
              </div>
            </figure>
          )
        })}
      </div>
    </div>
  )
}
