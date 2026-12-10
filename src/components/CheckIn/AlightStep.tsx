import { useEffect, useState } from 'react'
import { tripCourse, type MotisItinerary, type MotisPlace } from '../../api/transitous'
import { useI18n } from '../../i18n/context'
import { boardingIndex, courseStops, type Departure } from '../../lib/checkIn'
import { localTime } from '../../lib/format'

interface AlightStepProps {
  departure: Departure
  tz?: string
  busy: boolean
  onPick: (course: MotisItinerary, board: number, alight: number) => void
}

/** Step 3: where do you get off? The stops after yours, with their times. */
export function AlightStep({ departure, tz, busy, onPick }: AlightStepProps) {
  const { t } = useI18n()
  const [course, setCourse] = useState<MotisItinerary | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    tripCourse(departure.tripId, ctrl.signal)
      .then(setCourse)
      .catch(() => !ctrl.signal.aborted && setFailed(true))
    return () => ctrl.abort()
  }, [departure.tripId])

  if (failed) return <p className="check-in__note" role="status">{t(navigator.onLine ? 'checkin.error' : 'checkin.offline')}</p>
  if (!course?.legs[0]) return <p className="check-in__note">{t('checkin.loading')}</p>
  const stops: MotisPlace[] = courseStops(course.legs[0])
  const board = boardingIndex(stops, departure)
  return (
    <ul className="check-in__list">
      {stops.map((stop, i) =>
        i <= board ? null : (
          <li key={`${stop.stopId ?? stop.name}-${i}`}>
            <button type="button" className="check-in__row" onClick={() => onPick(course, board, i)} disabled={busy}>
              <span className="check-in__time">{stop.arrival ? localTime(stop.arrival, stop.tz ?? tz) : ''}</span>
              <span className="check-in__main">{stop.name}</span>
            </button>
          </li>
        ),
      )}
    </ul>
  )
}
