import { useState } from 'react'
import type { MotisItinerary } from '../../api/transitous'
import { saveTrip } from '../../db/db'
import { useDepartures } from '../../hooks/useDepartures'
import { useI18n } from '../../i18n/context'
import { checkInTrip, type Departure } from '../../lib/checkIn'
import { keepData } from '../../lib/persist'
import type { StopCandidate } from '../../providers/types'
import { TransitousAttribution } from '../Attribution/TransitousAttribution'
import { useDuplicateGuard } from '../DuplicateGuard/useDuplicateGuard'
import { Icon } from '../Icon/Icon'
import { AlightStep } from './AlightStep'
import { DepartureBoard } from './DepartureBoard'
import { NearbyStep } from './NearbyStep'
import '../AddTrip/AddTripPanel.css'
import './CheckIn.css'

interface CheckInPanelProps {
  onClose: () => void
  onSaved: (tripId: number) => void
  /** The other ways in: search a connection, or enter the trip by hand (also offline). */
  onSearch: () => void
}

/**
 * "Ich fahre jetzt": where are you → the departure board → tap your departure → where you get off.
 * Only the ridden section is stored, with its stops and track.
 */
export function CheckInPanel({ onClose, onSaved, onSearch }: CheckInPanelProps) {
  const { t } = useI18n()
  const [stop, setStop] = useState<StopCandidate | null>(null)
  const [departure, setDeparture] = useState<Departure | null>(null)
  const [saving, setSaving] = useState(false)
  const [now] = useState(() => new Date())
  const board = useDepartures(stop)
  const { guard, dialog } = useDuplicateGuard()

  const back = () => (departure ? setDeparture(null) : setStop(null))
  const save = (course: MotisItinerary, from: number, to: number) => {
    const { trip, stations } = checkInTrip(course, from, to, stop ? [stop] : [])
    void guard(trip, stations, async () => {
      setSaving(true)
      const id = await saveTrip(trip, stations)
      void keepData()
      onSaved(id)
    })
  }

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
          {departure ? t('checkin.alight') : stop ? stop.name : t('home.rideNow')}
        </h2>
        <button type="button" className="icon-btn add-trip__close" onClick={onClose} aria-label={t('add.close')} title={t('add.close')}>
          <Icon name="close" />
        </button>
      </header>
      <div className="add-trip__body">
        {!stop && <NearbyStep onPick={setStop} />}
        {stop && !departure && (
          <>
            {board.status === 'loading' && <p className="check-in__note">{t('checkin.loading')}</p>}
            {(board.status === 'error' || board.status === 'offline') && (
              <p className="check-in__note" role="status">{t(board.status === 'offline' ? 'checkin.offline' : 'checkin.error')}</p>
            )}
            {board.status === 'done' && board.departures.length === 0 && <p className="check-in__note">{t('checkin.noDepartures')}</p>}
            {board.status === 'done' && <DepartureBoard departures={board.departures} tz={stop.tz} now={now} onPick={setDeparture} />}
          </>
        )}
        {departure && <AlightStep departure={departure} tz={stop?.tz} busy={saving} onPick={save} />}
        <button type="button" className="btn btn--link check-in__other" onClick={onSearch}>
          {t('checkin.other')}
        </button>
        <p className="add-trip__attribution">
          <TransitousAttribution />
        </p>
      </div>
      {dialog}
    </div>
  )
}
