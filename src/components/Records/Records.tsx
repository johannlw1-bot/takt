import { useI18n } from '../../i18n/context'
import { dayMonthYear, formatDistance, formatMinutes, localDateLong, monthYear, shortStationName } from '../../lib/format'
import type { PersonalRecord } from '../../lib/records'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import './Records.css'

interface RecordsProps {
  records: PersonalRecord[]
  stations: Map<string, Station>
  onOpenTrip: (tripId: number) => void
}

/** Personal bests as a quiet list: what, the figure, and the trip that set it (tap to open). */
export function Records({ records, stations, onOpenTrip }: RecordsProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const route = (trip: Trip) =>
    [trip.originId, trip.destinationId].map((id) => shortStationName(stations.get(id)?.name ?? '')).join(' → ')
  const when = (trip: Trip) => dayMonthYear(trip.departure, locale, stations.get(trip.originId)?.tz)

  return (
    <ul className="records card">
      {records.map((r) => {
        const value =
          r.kind === 'longest' || r.kind === 'bestMonth' ? formatDistance(r.km, units, locale)
          : r.kind === 'longestTime' ? formatMinutes(r.minutes, { hours: t('unit.hours'), minutes: t('unit.minutes') })
          : r.kind === 'busiestDay' ? t('records.trips').replace('{count}', String(r.count))
          : r.kind === 'longestPause' ? t('records.days').replace('{count}', String(r.days))
          : r.time
        const meta =
          r.kind === 'busiestDay' ? localDateLong(`${r.date}T12:00:00Z`, locale, r.tz)
          : r.kind === 'bestMonth' ? `${monthYear(`${r.month}-15T12:00:00Z`, locale)} · ${t('records.trips').replace('{count}', String(r.count))}`
          : r.kind === 'longestPause' ? t('records.between').replace('{from}', when(r.from)).replace('{to}', when(r.to))
          : `${route(r.trip)} · ${when(r.trip)}`
        const body = (
          <>
            <span className="records__label">{t(`records.${r.kind}`)}</span>
            <span className="records__value">{value}</span>
            <span className="records__meta">{meta}</span>
          </>
        )
        const id = r.kind === 'busiestDay' || r.kind === 'bestMonth' ? undefined : r.kind === 'longestPause' ? r.to.id : r.trip.id
        return (
          <li key={r.kind}>
            {id != null ? (
              <button type="button" className="records__row" onClick={() => onOpenTrip(id)}>
                {body}
              </button>
            ) : (
              <div className="records__row">{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
