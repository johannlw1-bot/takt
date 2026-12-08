import { useEffect, useMemo, useRef } from 'react'
import { useI18n } from '../../i18n/context'
import type { Station, Trip } from '../../types/transit'
import { BottomSheet } from '../BottomSheet/BottomSheet'
import { TripTicket } from '../TripTicket/TripTicket'
import './TripSheet.css'

interface TripSheetProps {
  trips: Trip[]
  stations: Station[]
  peekHeight: number
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  selectedTripId: number | null
  onSelectTrip: (id: number) => void
}

/** Bottom sheet listing all trips as tickets, newest first. */
export function TripSheet({ trips, stations, selectedTripId, onSelectTrip, ...sheet }: TripSheetProps) {
  const { t } = useI18n()
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations])
  const sorted = useMemo(
    () => [...trips].sort((a, b) => b.departure.localeCompare(a.departure)),
    [trips],
  )
  const listRef = useRef<HTMLUListElement>(null)

  // Bring the selected ticket to the top so it is what the collapsed sheet peeks at.
  useEffect(() => {
    if (selectedTripId == null) return
    listRef.current
      ?.querySelector(`[data-trip-id="${selectedTripId}"]`)
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [selectedTripId])

  const totalKm = trips.reduce((sum, trip) => sum + (trip.distanceKm ?? 0), 0)

  return (
    <BottomSheet
      {...sheet}
      toggleLabel={sheet.expanded ? t('sheet.collapse') : t('sheet.expand')}
      header={
        <div className="trip-sheet__header">
          <h2 className="trip-sheet__title">{t('sheet.title')}</h2>
          <p className="trip-sheet__summary">
            <span>{trips.length}</span> {t('sheet.trips')} · <span>{totalKm.toLocaleString()}</span> km
          </p>
        </div>
      }
    >
      {trips.length === 0 ? (
        <p className="trip-sheet__empty">{t('trips.empty')}</p>
      ) : (
        <ul ref={listRef} className="trip-sheet__list">
          {sorted.map((trip) => {
            const origin = stationsById.get(trip.originId)
            const destination = stationsById.get(trip.destinationId)
            if (!origin || !destination || trip.id == null) return null
            const id = trip.id
            return (
              <li key={id} data-trip-id={id}>
                <TripTicket
                  trip={trip}
                  origin={origin}
                  destination={destination}
                  selected={id === selectedTripId}
                  onSelect={() => onSelectTrip(id)}
                />
              </li>
            )
          })}
        </ul>
      )}
    </BottomSheet>
  )
}
