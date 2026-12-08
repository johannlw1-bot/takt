import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { formatDistance } from '../../lib/format'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { AddTripButton } from '../AddTrip/AddTripButton'
import { BottomSheet } from '../BottomSheet/BottomSheet'
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog'
import { TripTicket } from '../TripTicket/TripTicket'
import './TripSheet.css'

interface TripSheetProps {
  trips: Trip[]
  stations: Station[]
  isDemo: boolean
  peekHeight: number
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  selectedTripId: number | null
  onSelectTrip: (id: number) => void
  onAddTrip: () => void
  onDeleteTrip: (id: number) => void
}

/** Bottom sheet listing all trips as tickets, newest first. */
export function TripSheet(props: TripSheetProps) {
  const { trips, stations, isDemo, selectedTripId, onSelectTrip, onAddTrip, onDeleteTrip, ...sheet } = props
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])
  const sorted = useMemo(() => [...trips].sort((a, b) => b.departure.localeCompare(a.departure)), [trips])
  const totalKm = trips.reduce((sum, trip) => sum + (trip.distanceKm ?? 0), 0)

  // Bring the selected ticket to the top so it is what the collapsed sheet peeks at.
  // Without a selection, show the newest trips again.
  useEffect(() => {
    if (selectedTripId == null) {
      listRef.current?.parentElement?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    listRef.current
      ?.querySelector(`[data-trip-id="${selectedTripId}"]`)
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [selectedTripId, trips])

  return (
    <>
      <BottomSheet
        {...sheet}
        toggleLabel={sheet.expanded ? t('sheet.collapse') : t('sheet.expand')}
        header={
          <div className="trip-sheet__header">
            <div>
              <h2 className="trip-sheet__title">{t('sheet.title')}</h2>
              <p className="trip-sheet__summary">
                <span>{trips.length}</span> {t('sheet.trips')} · <span>{formatDistance(totalKm, units, locale)}</span>
              </p>
            </div>
            <AddTripButton onClick={onAddTrip} />
          </div>
        }
      >
        {isDemo && <p className="trip-sheet__hint">{t('sheet.demoHint')}</p>}
        <ul ref={listRef} className="trip-sheet__list">
          {sorted.map((trip) => {
            const origin = stationsById.get(trip.originId)
            const destination = stationsById.get(trip.destinationId)
            if (!origin || !destination || trip.id == null) return null
            const id = trip.id
            const selected = id === selectedTripId
            return (
              <li key={id} data-trip-id={id}>
                <TripTicket
                  trip={trip}
                  origin={origin}
                  destination={destination}
                  selected={selected}
                  onSelect={() => onSelectTrip(id)}
                />
                {selected && trip.source !== 'demo' && (
                  <div className="trip-sheet__actions">
                    <button type="button" className="btn btn--link trip-sheet__delete" onClick={() => setConfirmDelete(id)}>
                      {t('ticket.delete')}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </BottomSheet>
      <ConfirmDialog
        open={confirmDelete != null}
        title={t('delete.title')}
        body={t('delete.body')}
        confirmLabel={t('delete.confirm')}
        cancelLabel={t('delete.cancel')}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete != null) onDeleteTrip(confirmDelete)
          setConfirmDelete(null)
        }}
      />
    </>
  )
}
