import { useI18n } from '../../i18n/context'
import { duration, formatDistance, localDate, localTime, stationCode } from '../../lib/format'
import { useSettings } from '../../settings/context'
import { modeColorVar, type Station, type Trip } from '../../types/transit'
import './TripTicket.css'

interface TripTicketProps {
  trip: Trip
  origin: Station
  destination: Station
  selected: boolean
  onSelect: () => void
}

/** A trip rendered as a perforated train ticket. */
export function TripTicket({ trip, origin, destination, selected, onSelect }: TripTicketProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const firstLine = trip.legs[0]?.line ?? trip.line

  return (
    <button
      type="button"
      className={`ticket${selected ? ' ticket--selected' : ''}`}
      style={{ '--ticket-mode': modeColorVar(trip.mode) } as React.CSSProperties}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <div className="ticket__main">
        <div className="ticket__mode">
          <span className="ticket__mode-dot" aria-hidden="true" />
          {t(`mode.${trip.mode}`)}
          {trip.source === 'demo' && <span className="ticket__stamp">{t('ticket.example')}</span>}
        </div>
        <div className="ticket__route">
          <span className="ticket__code">{stationCode(origin)}</span>
          <span className="ticket__track" aria-hidden="true" />
          <span className="ticket__code">{stationCode(destination)}</span>
        </div>
        <div className="ticket__row ticket__times">
          <span>{localTime(trip.departure, origin.tz)}</span>
          <span>{trip.arrival ? localTime(trip.arrival, destination.tz) : '--:--'}</span>
        </div>
        <div className="ticket__row ticket__names">
          <span>{origin.name}</span>
          <span>{destination.name}</span>
        </div>
        <div className="ticket__date">{localDate(trip.departure, locale, origin.tz)}</div>
      </div>
      <div className="ticket__stub">
        {firstLine && (
          <span className="ticket__line">
            {firstLine}
            {trip.legs.length > 1 && ` +${trip.legs.length - 1}`}
          </span>
        )}
        <dl className="ticket__facts">
          {trip.distanceKm != null && (
            <div>
              <dt>{t('ticket.distance')}</dt>
              <dd>{formatDistance(trip.distanceKm, units, locale)}</dd>
            </div>
          )}
          {trip.arrival && (
            <div>
              <dt>{trip.transfers ? `${t('ticket.duration')} · ${trip.transfers}×` : t('ticket.duration')}</dt>
              <dd>{duration(trip.departure, trip.arrival)}</dd>
            </div>
          )}
        </dl>
      </div>
    </button>
  )
}
