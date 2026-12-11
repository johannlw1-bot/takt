import { db } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { localDateTimeShort, shortStationName } from '../../lib/format'
import { missedPlan } from '../../lib/missedPlan'
import type { Station, Trip } from '../../types/transit'
import './MissedPlan.css'

interface MissedPlanProps {
  trips: Trip[]
  stations: Map<string, Station>
  onOpenTrip: (tripId: number) => void
}

/**
 * A trip planned ahead is over: "Did you take it?". Yes keeps it for good; no opens it, where it can
 * be changed or deleted (with the usual confirmation – nothing is deleted from here).
 */
export function MissedPlan({ trips, stations, onOpenTrip }: MissedPlanProps) {
  const { t, locale } = useI18n()
  const trip = missedPlan(trips)
  const origin = trip && stations.get(trip.originId)
  const destination = trip && stations.get(trip.destinationId)
  if (!trip || trip.id == null || !origin || !destination) return null
  const id = trip.id

  return (
    <section className="missed-plan card" aria-labelledby="missed-plan-title">
      <p id="missed-plan-title" className="missed-plan__title">
        {t('missedPlan.title')}
      </p>
      <p className="missed-plan__trip">
        {shortStationName(origin.name)} → {shortStationName(destination.name)}
        <span className="missed-plan__when">{localDateTimeShort(trip.departure, locale, origin.tz)}</span>
      </p>
      <div className="missed-plan__actions">
        <button type="button" className="btn btn--ghost" onClick={() => onOpenTrip(id)}>
          {t('missedPlan.no')}
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => void db.trips.update(id, { confirmedAt: new Date().toISOString() })}>
          {t('missedPlan.yes')}
        </button>
      </div>
    </section>
  )
}
