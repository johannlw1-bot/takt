import { useState } from 'react'
import { updateTrip } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { enrichTrip } from '../../lib/enrich'
import { needsDetails } from '../../lib/stops'
import { resolveTripShapes } from '../../providers/shapes/resolveShape'
import type { Station, Trip } from '../../types/transit'
import './TripDetailsAction.css'

type State = 'idle' | 'loading' | 'not-found' | 'shape-only' | 'offline' | 'error'

/**
 * For trips without their stops: "Details nachladen" (or "Strecke ergänzen" for manual trips).
 * Only works while the timetable still has that day; otherwise a friendly note.
 */
export function TripDetailsAction({ trip, stations }: { trip: Trip; stations: Map<string, Station> }) {
  const { t } = useI18n()
  const [state, setState] = useState<State>('idle')
  if (trip.id == null || !needsDetails(trip)) return null
  const manual = trip.source === 'manual'
  // Stops known (e.g. from an older version) but not the track: say so, not "only start and end".
  const hasStops = trip.legs.every((leg) => (leg.stops?.length ?? 0) > 2)
  const routed = trip.legs.every((leg) => leg.geometrySource === 'road')
  const text = routed ? 'detail.roadOnly' : hasStops ? 'detail.trackMissing' : manual ? 'detail.routeMissing' : 'detail.stopsMissing'

  const load = async () => {
    setState('loading')
    const result = await enrichTrip(trip, stations)
    if (result.status === 'ok') return updateTrip(trip.id!, await resolveTripShapes(result.trip, stations), [])
    if (result.status !== 'not-found') return setState(result.status)
    // No timetable match: at least draw the route over the road network where that applies.
    const shaped = await resolveTripShapes(trip, stations)
    const improved = shaped.legs.some((leg, i) => leg.geometry && !trip.legs[i].geometry)
    if (improved) await updateTrip(trip.id!, shaped, [])
    setState(improved ? 'shape-only' : 'not-found')
  }

  return (
    <div className="trip-details-action">
      <p className="trip-details-action__text">{t(text)}</p>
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
