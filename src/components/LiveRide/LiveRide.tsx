import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { courseStops } from '../../lib/checkIn'
import { formatMinutes, lineLabel, localTime, shortStationName } from '../../lib/format'
import { legLine, toTransportMode } from '../../lib/itinerary'
import { isActiveRide, rideState } from '../../lib/liveRide'
import { useSettings } from '../../settings/context'
import { AlightList } from '../CheckIn/AlightList'
import { LinePlate } from '../LinePlate/LinePlate'
import { useRideActions } from './useRideActions'
import '../CheckIn/CheckIn.css'
import './LiveRide.css'

/** How often the countdown moves on. */
const TICK_MS = 30_000

/**
 * The ride you're checked in to, Live-Activity style: line and direction, the next stop, a
 * countdown, the progress (in the live color), then "choose your stop" and "get off".
 */
export function LiveRide({ onSaved }: { onSaved: (tripId: number) => void }) {
  const { t } = useI18n()
  const { settings, updateSettings } = useSettings()
  // A broken stored ride must never take the start screen down: ignore it and clear it.
  const ride = isActiveRide(settings.activeRide) ? settings.activeRide : null
  const broken = settings.activeRide != null && !ride
  useEffect(() => {
    if (broken) updateSettings({ activeRide: null })
  }, [broken, updateSettings])
  const [now, setNow] = useState(() => new Date())
  const [choosing, setChoosing] = useState(false)
  const actions = useRideActions(ride, onSaved)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TICK_MS)
    return () => clearInterval(timer)
  }, [])

  const leg = ride?.course.legs[0]
  if (!ride || !leg) return null
  const stops = courseStops(leg)
  const state = rideState(ride, now)
  const mode = toTransportMode(leg.mode) ?? 'train'
  const line = legLine(leg)
  const units = { hours: t('unit.hours'), minutes: t('unit.minutes') }
  const name = (i: number) => shortStationName(stops[i].name)
  const target = stops[state.target]
  const headline =
    state.phase === 'before' ? t('live.departsIn').replace('{time}', formatMinutes(state.minutes, units))
    : state.phase === 'arrived' ? t('live.arrived').replace('{stop}', name(state.target))
    : t('live.next').replace('{stop}', name(state.next))
  const detail =
    state.phase === 'arrived' ? t('live.saveHint')
    : `${t(ride.alight != null ? 'live.arrivalAt' : 'live.lineEnd').replace('{stop}', name(state.target))} ${localTime(target.arrival ?? '', target.tz)}` +
      (state.phase === 'riding' ? ` · ${t('live.in').replace('{time}', formatMinutes(state.minutes, units))}` : '')

  return (
    <section className="live-ride card" aria-label={t('live.title')}>
      <div className="live-ride__top">
        <span className="live-ride__status">{t('live.title')}</span>
        <LinePlate mode={mode} line={line ? lineLabel(line, t(`mode.${mode}`)) : t(`mode.${mode}`)} />
        {leg.headsign && <span className="live-ride__headsign">→ {leg.headsign}</span>}
      </div>
      <p className="live-ride__headline">{headline}</p>
      <p className="live-ride__detail">{detail}</p>
      <span className="live-ride__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(state.progress * 100)}>
        <span style={{ width: `${state.progress * 100}%` }} />
      </span>
      <div className="live-ride__actions">
        <button type="button" className="btn btn--secondary" onClick={() => setChoosing(!choosing)} aria-expanded={choosing}>
          {t(ride.alight != null ? 'live.change' : 'live.choose')}
        </button>
        <button type="button" className="btn btn--primary" onClick={() => actions.getOff(new Date())}>
          {t('live.getOff')}
        </button>
      </div>
      {choosing && (
        <AlightList
          stops={stops}
          board={ride.board}
          chosen={ride.alight}
          tz={ride.stop.tz}
          onPick={(i) => {
            actions.choose(i)
            setChoosing(false)
          }}
        />
      )}
      <button type="button" className="btn btn--link live-ride__discard" onClick={actions.discard}>
        {t('live.discard')}
      </button>
      {actions.dialog}
    </section>
  )
}
