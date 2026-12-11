import { useEffect, useRef, useState } from 'react'
import { useCourse } from '../../hooks/useCourse'
import { useDepartures } from '../../hooks/useDepartures'
import { useI18n } from '../../i18n/context'
import { boardingIndex, courseStops, type Departure } from '../../lib/checkIn'
import type { StopCandidate } from '../../providers/types'
import { useSettings } from '../../settings/context'
import { TransitousAttribution } from '../Attribution/TransitousAttribution'
import { Icon } from '../Icon/Icon'
import { DepartureBoard } from './DepartureBoard'
import { NearbyStep } from './NearbyStep'
import '../AddTrip/AddTripPanel.css'
import './CheckIn.css'

interface CheckInPanelProps {
  onClose: () => void
  /** Checked in: the live ride takes over on the start screen. */
  onCheckedIn: () => void
  /** The other ways in: search a connection, or enter the trip by hand (also offline). */
  onSearch: () => void
}

/**
 * "Ich fahre jetzt": where are you → the departure board → one tap on your departure = checked in.
 * Where you get off is chosen during the ride (or when you get off).
 */
export function CheckInPanel({ onClose, onCheckedIn, onSearch }: CheckInPanelProps) {
  const { t } = useI18n()
  const { updateSettings } = useSettings()
  const [stop, setStop] = useState<StopCandidate | null>(null)
  const [departure, setDeparture] = useState<Departure | null>(null)
  const [now] = useState(() => new Date())
  const board = useDepartures(stop)
  const { course, failed } = useCourse(departure?.tripId ?? null)

  // The course is there: checked in (once).
  const done = useRef(false)
  useEffect(() => {
    if (!course || !departure || !stop || done.current) return
    done.current = true
    const boardAt = boardingIndex(courseStops(course.legs[0]), departure)
    updateSettings({ activeRide: { course, board: boardAt, stop, checkedInAt: new Date().toISOString() } })
    onCheckedIn()
  }, [course, departure, stop, updateSettings, onCheckedIn])

  const back = () => (departure ? setDeparture(null) : setStop(null))
  const note =
    departure && failed ? (navigator.onLine ? 'checkin.error' : 'checkin.offline')
    : departure ? 'checkin.checkingIn'
    : board.status === 'loading' ? 'checkin.loading'
    : board.status === 'offline' ? 'checkin.offline'
    : board.status === 'error' ? 'checkin.error'
    : board.status === 'done' && board.departures.length === 0 ? 'checkin.noDepartures'
    : null

  return (
    <div className="add-trip" role="dialog" aria-modal="true" aria-labelledby="check-in-title">
      <header className="add-trip__header">
        {stop ? (
          <button type="button" className="icon-btn" onClick={back} aria-label={t('add.back')} title={t('add.back')}>
            <Icon name="back" />
          </button>
        ) : (
          <span />
        )}
        <h2 id="check-in-title" className="add-trip__title">
          {stop ? stop.name : t('home.rideNow')}
        </h2>
        <button type="button" className="icon-btn add-trip__close" onClick={onClose} aria-label={t('add.close')} title={t('add.close')}>
          <Icon name="close" />
        </button>
      </header>
      <div className="add-trip__body">
        {!stop && <NearbyStep onPick={setStop} />}
        {stop && note && <p className="check-in__note" role="status">{t(note)}</p>}
        {stop && !departure && board.status === 'done' && (
          <DepartureBoard departures={board.departures} tz={stop.tz} now={now} onPick={setDeparture} />
        )}
        <button type="button" className="btn btn--link check-in__other" onClick={onSearch}>
          {t('checkin.other')}
        </button>
        <p className="add-trip__attribution">
          <TransitousAttribution />
        </p>
      </div>
    </div>
  )
}
