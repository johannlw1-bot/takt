import { useI18n } from '../../i18n/context'
import type { Departure } from '../../lib/checkIn'
import { lineLabel, localTime } from '../../lib/format'
import { LinePlate } from '../LinePlate/LinePlate'

interface DepartureBoardProps {
  departures: Departure[]
  tz?: string
  now: Date
  onPick: (departure: Departure) => void
}

/** Step 2: the board. One tap on a departure = checked in. Gone and cancelled ones are quiet. */
export function DepartureBoard({ departures, tz, now, onPick }: DepartureBoardProps) {
  const { t } = useI18n()
  return (
    <ul className="check-in__list">
      {departures.map((d) => {
        const gone = Date.parse(d.time) < now.getTime()
        const late = d.realTime && d.time !== d.scheduled
        return (
          <li key={d.tripId}>
            <button
              type="button"
              className={`check-in__row check-in__departure${gone || d.cancelled ? ' check-in__row--quiet' : ''}`}
              onClick={() => onPick(d)}
              disabled={d.cancelled}
            >
              <span className="check-in__time">
                {localTime(late ? d.scheduled : d.time, tz)}
                {late && <span className="check-in__realtime">{localTime(d.time, tz)}</span>}
              </span>
              <span className="check-in__main">
                <LinePlate mode={d.mode} line={d.line ? lineLabel(d.line, t(`mode.${d.mode}`)) : t(`mode.${d.mode}`)} />
                <span className="check-in__headsign">{d.cancelled ? t('checkin.cancelled') : d.headsign}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
