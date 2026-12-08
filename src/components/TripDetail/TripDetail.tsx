import { lazy, Suspense } from 'react'
import { useI18n } from '../../i18n/context'
import type { Station, Trip } from '../../types/transit'
import './TripDetail.css'

// MapLibre is only needed here, so it loads on first use instead of with the app shell.
const RouteMap = lazy(() => import('../RouteMap/RouteMap').then((m) => ({ default: m.RouteMap })))

interface TripDetailProps {
  trips: Trip[]
  stations: Station[]
  tripId: number
  onBack: () => void
  /** Where "back" leads (default: the globe). */
  backLabel?: string
  bottomInset: number
}

/** Detail view: the flat map zoomed to one trip, with a way back to the globe. */
export function TripDetail({ trips, stations, tripId, onBack, backLabel, bottomInset }: TripDetailProps) {
  const { t } = useI18n()
  return (
    <div className="trip-detail">
      <Suspense fallback={null}>
        <RouteMap trips={trips} stations={stations} tripId={tripId} topInset={DETAIL_HEADER} bottomInset={bottomInset} />
      </Suspense>
      <button type="button" className="trip-detail__back" onClick={onBack}>
        <span aria-hidden="true">‹</span> {backLabel ?? t('detail.back')}
      </button>
    </div>
  )
}

/** Space reserved at the top for the back button. */
const DETAIL_HEADER = 64
