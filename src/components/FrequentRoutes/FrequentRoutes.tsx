import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { shortStationName } from '../../lib/format'
import { frequentRoutes } from '../../lib/frequentRoutes'
import { routeStops } from '../../lib/returnTrip'
import type { StopCandidate } from '../../providers/types'
import './FrequentRoutes.css'

interface FrequentRoutesProps {
  onPick: (stops: { from: StopCandidate; to: StopCandidate }) => void
}

/** "Your routes": the most ridden ones as one-tap shortcuts for from and to (from IndexedDB, offline too). */
export function FrequentRoutes({ onPick }: FrequentRoutesProps) {
  const { t } = useI18n()
  const trips = useLiveQuery(() => db.trips.toArray(), [])
  const stations = useLiveQuery(() => db.stations.toArray(), [])
  const routes = useMemo(() => {
    if (!trips || !stations) return []
    const byId = new Map(stations.map((s) => [s.id, s]))
    return frequentRoutes(trips).flatMap((r) => {
      const stops = routeStops(r.originId, r.destinationId, byId)
      return stops ? [{ ...r, stops }] : []
    })
  }, [trips, stations])
  if (routes.length === 0) return null

  return (
    <div className="frequent-routes" role="group" aria-labelledby="frequent-routes-title">
      <p id="frequent-routes-title" className="frequent-routes__title">
        {t('add.yourRoutes')}
      </p>
      <div className="frequent-routes__list">
        {routes.map((r) => (
          <button key={`${r.originId}>${r.destinationId}`} type="button" className="frequent-routes__route" onClick={() => onPick(r.stops)}>
            {shortStationName(r.stops.from.name)} → {shortStationName(r.stops.to.name)}
            <span className="frequent-routes__count">{r.count}×</span>
          </button>
        ))}
      </div>
    </div>
  )
}
