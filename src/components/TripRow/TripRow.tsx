import { Fragment } from 'react'
import { useI18n } from '../../i18n/context'
import { formatDistance, formatMinutes, lineLabel, localDateTimeShort, shortStationName } from '../../lib/format'
import { legMinutes } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import { modeColorVar, type Station, type Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import './TripRow.css'

interface TripRowProps {
  trip: Trip
  origin: Station
  destination: Station
  onSelect: () => void
}

/** One trip as a calm row: mode icon, "A → B", line · duration · date, distance. */
export function TripRow({ trip, origin, destination, onSelect }: TripRowProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const minutes = trip.arrival ? (Date.parse(trip.arrival) - Date.parse(trip.departure)) / 60_000 : legMinutes(trip.legs[0], trip)
  const line = trip.legs[0]?.line ?? trip.line
  const meta = [
    line && lineLabel(line, t(`mode.${trip.mode}`)) + (trip.legs.length > 1 ? ` +${trip.legs.length - 1}` : ''),
    minutes > 0 && formatMinutes(minutes, { hours: t('unit.hours'), minutes: t('unit.minutes') }),
    localDateTimeShort(trip.departure, locale, origin.tz),
  ].filter(Boolean)

  return (
    <button
      type="button"
      className="trip-row"
      style={{ '--row-mode': modeColorVar(trip.mode) } as React.CSSProperties}
      onClick={onSelect}
    >
      <span className="trip-row__icon" title={t(`mode.${trip.mode}`)}>
        <Icon name={trip.mode} size={20} />
      </span>
      <span className="trip-row__text">
        <span className="trip-row__title">
          {shortStationName(origin.name)} → {shortStationName(destination.name)}
        </span>
        {/* Each part stays whole; when the row is narrow, the date and time move to a second line. */}
        <span className="trip-row__meta">
          {meta.map((part, i) => (
            <Fragment key={i}>
              {/* No-break space: a wrapped line never starts with the dot. */}
              {i > 0 && '\u00a0· '}
              <span className="trip-row__part">{part}</span>
            </Fragment>
          ))}
        </span>
      </span>
      <span className="trip-row__end">
        <span className="trip-row__km">{trip.distanceKm != null ? formatDistance(trip.distanceKm, units, locale) : ''}</span>
        {trip.note?.trim() && (
          <span className="trip-row__note" role="img" aria-label={t('home.hasNote')} title={t('home.hasNote')}>
            <Icon name="note" size={14} />
          </span>
        )}
      </span>
    </button>
  )
}
