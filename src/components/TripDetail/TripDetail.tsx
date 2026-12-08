import { lazy, Suspense, useState } from 'react'
import { useI18n } from '../../i18n/context'
import type { Station, Trip } from '../../types/transit'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { Icon } from '../Icon/Icon'
import './TripDetail.css'

// MapLibre is only needed here, so it loads on first use instead of with the app shell.
const RouteMap = lazy(() => import('../RouteMap/RouteMap').then((m) => ({ default: m.RouteMap })))

interface TripDetailProps {
  trips: Trip[]
  stations: Station[]
  tripId: number
  onBack: () => void
  /** Where "back" leads (default: the start screen). */
  backLabel?: string
  bottomInset: number
  /** Missing for demo trips. */
  onDelete?: () => void
}

/** Detail view: the map zoomed to one trip, with a way back. */
export function TripDetail({ trips, stations, tripId, onBack, backLabel, bottomInset, onDelete }: TripDetailProps) {
  const { t } = useI18n()
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="trip-detail">
      <Suspense fallback={null}>
        <RouteMap trips={trips} stations={stations} tripId={tripId} topInset={DETAIL_HEADER} bottomInset={bottomInset} />
      </Suspense>
      <div className="trip-detail__bar">
        <button type="button" className="icon-btn trip-detail__button" onClick={onBack} aria-label={backLabel ?? t('detail.back')} title={backLabel ?? t('detail.back')}>
          <Icon name="back" />
        </button>
        {onDelete && (
          <button type="button" className="icon-btn trip-detail__button" onClick={() => setConfirming(true)} aria-label={t('ticket.delete')} title={t('ticket.delete')}>
            <Icon name="trash" />
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        title={t('delete.title')}
        body={t('delete.body')}
        confirmLabel={t('delete.confirm')}
        cancelLabel={t('delete.cancel')}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          onDelete?.()
        }}
      />
    </div>
  )
}

/** Space reserved at the top for the round buttons. */
const DETAIL_HEADER = 72
