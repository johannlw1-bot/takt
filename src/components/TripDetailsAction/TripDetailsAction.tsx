import { useState } from 'react'
import { updateTrip } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { enrichTrip } from '../../lib/enrich'
import { needsDetails } from '../../lib/stops'
import type { Station, Trip } from '../../types/transit'
import './TripDetailsAction.css'

type State = 'idle' | 'loading' | 'not-found' | 'offline' | 'error'

/**
 * For trips without their stops: "Details nachladen" (or "Strecke ergänzen" for manual trips).
 * Only works while the timetable still has that day; otherwise a friendly note.
 */
export function TripDetailsAction({ trip, stations }: { trip: Trip; stations: Map<string, Station> }) {
  const { t } = useI18n()
  const [state, setState] = useState<State>('idle')
  if (trip.id == null || !needsDetails(trip)) return null
  const manual = trip.source === 'manual'

  const load = async () => {
    setState('loading')
    const result = await enrichTrip(trip, stations)
    if (result.status === 'ok') await updateTrip(trip.id!, result.trip, [])
    else setState(result.status)
  }

  return (
    <div className="trip-details-action">
      <p className="trip-details-action__text">{t(manual ? 'detail.routeMissing' : 'detail.stopsMissing')}</p>
      <button type="button" className="btn btn--secondary" onClick={() => void load()} disabled={state === 'loading'}>
        {state === 'loading' ? t('detail.loading') : t(manual ? 'detail.addRoute' : 'detail.loadDetails')}
      </button>
      {state !== 'idle' && state !== 'loading' && (
        <p className="trip-details-action__note" role="status">
          {t(`detail.${state}`)}
        </p>
      )}
    </div>
  )
}
