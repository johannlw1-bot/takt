import { localTime } from '../../lib/format'
import type { Stop } from '../../types/transit'
import './StopList.css'

interface StopListProps {
  stops: Stop[]
  /** Fallback time zone for stops without one. */
  tz?: string
}

/** The stops of one leg as a line with dots: time on the left, name on the right. */
export function StopList({ stops, tz }: StopListProps) {
  return (
    <ol className="stop-list">
      {stops.map((stop, i) => {
        const end = i === 0 || i === stops.length - 1
        // Get on: departure; get off: arrival; in between: departure (the time the vehicle leaves).
        const time = i === stops.length - 1 ? (stop.arrival ?? stop.departure) : (stop.departure ?? stop.arrival)
        return (
          <li key={`${stop.id}-${i}`} className={`stop-list__stop${end ? ' stop-list__stop--end' : ''}`}>
            <span className="stop-list__time">{time ? localTime(time, stop.tz ?? tz) : ''}</span>
            <span className="stop-list__dot" aria-hidden="true" />
            <span className="stop-list__name">{stop.name}</span>
          </li>
        )
      })}
    </ol>
  )
}
