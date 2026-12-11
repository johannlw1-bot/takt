import type { Map as MapLibreMap } from 'maplibre-gl'
import { lazy, Suspense, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { reducedMotion } from '../../lib/motion'
import { stopsOf } from '../../lib/stops'
import { useLab } from '../../settings/lab'
import type { Station, Trip } from '../../types/transit'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { EditTripPanel } from '../EditTrip/EditTripPanel'
import { Icon } from '../Icon/Icon'
import type { StopPick } from '../TripMap/TripMap'
import { ShareCard } from '../ShareCard/ShareCard'
import { TripReplay } from '../TripReplay/TripReplay'
import { TripSheet } from '../TripSheet/TripSheet'
import { StopCallout } from './StopCallout'
import { useDetailKeyboard } from './useDetailKeyboard'
import './TripDetail.css'

// MapLibre is only needed here, so it loads on first use instead of with the app shell.
const TripMap = lazy(() => import('../TripMap/TripMap').then((m) => ({ default: m.TripMap })))

interface TripDetailProps {
  trips: Trip[]
  stations: Map<string, Station>
  tripId: number
  onBack: () => void
  /** Where "back" leads (default: the start screen). */
  backLabel?: string
  /** Missing for demo trips. */
  onDelete?: () => void
  /** Log the way back, or the same way again (missing for demo trips). */
  onLogAgain?: (back: boolean) => void
  /** "All trips" at a stop: search the trip list for its name. */
  onSearchStop?: (name: string) => void
}

/** Detail view: the full-screen map zoomed to one trip, its sheet with the stops, a way back. */
export function TripDetail({ trips, stations, tripId, onBack, backLabel, onDelete, onLogAgain, onSearchStop }: TripDetailProps) {
  const { t } = useI18n()
  const [confirming, setConfirming] = useState(false)
  const [picked, setPicked] = useState<StopPick | null>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const replayOn = useLab('replay')
  const [sharing, setSharing] = useState(false)
  const [editing, setEditing] = useState(false)
  const trip = trips.find((tr) => tr.id === tripId)
  // Through stopsOf: legs without saved stops still have their two ends (as the map and sheet show them).
  const pickedLeg = picked && trip?.legs[picked.leg]
  const pickedStop = pickedLeg ? stopsOf(pickedLeg, stations)[picked.stop] : undefined
  const padding = { top: DETAIL_HEADER, bottom: SHEET_PEEK + 16, left: 64, right: 80 }
  // A stop tapped in the sheet: pick it and bring it into view on the map.
  const pickFromSheet = (leg: number, stop: number) => {
    const target = trip && stopsOf(trip.legs[leg], stations)[stop]
    if (!trip?.id || !target) return
    setPicked({ tripId: trip.id, leg, stop })
    map?.easeTo({ center: [target.lon, target.lat], zoom: Math.max(map.getZoom(), 11), padding, duration: reducedMotion() ? 0 : 700 })
  }
  const backRef = useDetailKeyboard(onBack, picked ? () => setPicked(null) : undefined)
  return (
    <div className="trip-detail">
      <Suspense fallback={null}>
        <TripMap
          trips={trips}
          stations={stations}
          focusTripId={tripId}
          padding={padding}
          zoomButtons
          onSelectStop={setPicked}
          onMap={setMap}
        />
      </Suspense>
      <div className="trip-detail__bar">
        <button ref={backRef} type="button" className="icon-btn trip-detail__button" onClick={onBack} aria-label={backLabel ?? t('detail.back')} title={backLabel ?? t('detail.back')}>
          <Icon name="back" />
        </button>
        <div className="trip-detail__actions">
          {replayOn && trip && <TripReplay map={map} trip={trip} stations={stations} />}
          {trip && (
            <button type="button" className="icon-btn trip-detail__button" onClick={() => setSharing(true)} aria-label={t('share.open')} title={t('share.open')}>
              <Icon name="share" />
            </button>
          )}
          {onDelete && (
            <button type="button" className="icon-btn trip-detail__button" onClick={() => setEditing(true)} aria-label={t('edit.open')} title={t('edit.open')}>
              <Icon name="edit" />
            </button>
          )}
          {onDelete && (
            <button type="button" className="icon-btn trip-detail__button" onClick={() => setConfirming(true)} aria-label={t('ticket.delete')} title={t('ticket.delete')}>
              <Icon name="trash" />
            </button>
          )}
        </div>
      </div>
      {pickedStop && trip && <StopCallout stop={pickedStop} tz={stations.get(trip.originId)?.tz} trips={trips} onClose={() => setPicked(null)} onSearch={onSearchStop} />}
      {trip && <TripSheet trip={trip} stations={stations} peekHeight={SHEET_PEEK} onLogAgain={onLogAgain} onPickStop={pickFromSheet} />}
      {editing && trip && <EditTripPanel trip={trip} stations={stations} onClose={() => setEditing(false)} />}
      {sharing && trip && <ShareCard trip={trip} stations={stations} onClose={() => setSharing(false)} />}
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
const DETAIL_HEADER = 76
/** Visible height of the collapsed sheet (handle + summary). */
const SHEET_PEEK = 248
