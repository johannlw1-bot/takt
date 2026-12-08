import { useI18n } from '../../i18n/context'
import { duration, localDate, localTime } from '../../lib/format'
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
        </div>
        <div className="ticket__route">
          <span className="ticket__code">{stationCode(origin)}</span>
          <span className="ticket__track" aria-hidden="true" />
          <span className="ticket__code">{stationCode(destination)}</span>
        </div>
        <div className="ticket__row ticket__times">
          <span>{localTime(trip.departure)}</span>
          <span>{trip.arrival ? localTime(trip.arrival) : '--:--'}</span>
        </div>
        <div className="ticket__row ticket__names">
          <span>{origin.name}</span>
          <span>{destination.name}</span>
        </div>
        <div className="ticket__date">{localDate(trip.departure, locale)}</div>
      </div>
      <div className="ticket__stub">
        {trip.line && <span className="ticket__line">{trip.line}</span>}
        <dl className="ticket__facts">
          {trip.distanceKm != null && (
            <div>
              <dt>{t('ticket.distance')}</dt>
              <dd>{trip.distanceKm} km</dd>
            </div>
          )}
          {trip.arrival && (
            <div>
              <dt>{t('ticket.duration')}</dt>
              <dd>{duration(trip.departure, trip.arrival)}</dd>
            </div>
          )}
        </dl>
      </div>
    </button>
  )
}

function stationCode(station: Station) {
  return station.code ?? station.name.slice(0, 3).toUpperCase()
}
