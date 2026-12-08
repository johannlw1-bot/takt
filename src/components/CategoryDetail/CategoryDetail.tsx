import { useMemo } from 'react'
import { useI18n } from '../../i18n/context'
import { computeStats, type StationIndex } from '../../lib/stats'
import { modeColorVar, type TransportMode, type Trip } from '../../types/transit'
import { PassportCard } from '../PassportCard/PassportCard'
import { PassportHighlights } from '../PassportHighlights/PassportHighlights'
import { PassportSection } from '../PassportSection/PassportSection'
import { TopLines } from '../TopLines/TopLines'
import { TripTicket } from '../TripTicket/TripTicket'
import './CategoryDetail.css'

interface CategoryDetailProps {
  mode: TransportMode
  /** Real trips of the chosen period (all categories; filtered here). */
  trips: Trip[]
  stations: StationIndex
  periodLabel: string
  onBack: () => void
  onOpenTrip: (tripId: number) => void
}

/** The passport for one category: same figures, its top lines, longest trip and all its trips. */
export function CategoryDetail({ mode, trips, stations, periodLabel, onBack, onOpenTrip }: CategoryDetailProps) {
  const { t } = useI18n()
  const stats = useMemo(() => computeStats(trips, stations, mode), [trips, stations, mode])

  return (
    <div className="category-detail" style={{ '--detail-mode': modeColorVar(mode) } as React.CSSProperties}>
      <header className="category-detail__header">
        <button type="button" className="category-detail__back" onClick={onBack}>
          <span aria-hidden="true">‹</span> {t('passport.back')}
        </button>
        <h2 className="category-detail__title">
          <span className="category-detail__dot" aria-hidden="true" />
          {t(`mode.${mode}`)}
        </h2>
      </header>
      <PassportCard summary={stats.summary} periodLabel={periodLabel} color={modeColorVar(mode)} />
      {stats.topLines.length > 0 && (
        <PassportSection title={t('passport.topLines')}>
          <TopLines lines={stats.topLines} />
        </PassportSection>
      )}
      <PassportSection title={t('passport.highlights')}>
        <PassportHighlights stats={stats} stations={stations} onOpenTrip={onOpenTrip} />
      </PassportSection>
      <PassportSection title={t('passport.allTrips')}>
        <ul className="category-detail__trips">
          {stats.rides.map(({ trip }) => {
            const origin = stations.get(trip.originId)
            const destination = stations.get(trip.destinationId)
            if (!origin || !destination || trip.id == null) return null
            const id = trip.id
            return (
              <li key={id}>
                <TripTicket trip={trip} origin={origin} destination={destination} selected={false} onSelect={() => onOpenTrip(id)} />
              </li>
            )
          })}
        </ul>
      </PassportSection>
    </div>
  )
}
