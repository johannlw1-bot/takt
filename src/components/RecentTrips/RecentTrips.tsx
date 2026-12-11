import { useMemo, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { searchTrips } from '../../lib/tripSearch'
import type { Station, Trip } from '../../types/transit'
import { TripList } from '../TripList/TripList'
import './RecentTrips.css'

/** Recent trips shown before "show all". */
const RECENT_COUNT = 5

interface RecentTripsProps {
  /** Newest first. */
  trips: Trip[]
  stations: Map<string, Station>
  onOpenTrip: (tripId: number) => void
}

/** The newest trips; "show all" opens the whole list with a search over stops, lines and notes. */
export function RecentTrips({ trips, stations, onOpenTrip }: RecentTripsProps) {
  const { t } = useI18n()
  const [showAll, setShowAll] = useState(false)
  const [query, setQuery] = useState('')
  const found = useMemo(() => (showAll ? searchTrips(trips, stations, query) : trips.slice(0, RECENT_COUNT)), [showAll, trips, stations, query])

  return (
    <>
      {showAll && (
        <label className="recent-trips__search">
          <span className="sr-only">{t('home.search')}</span>
          <input
            type="search"
            className="field-input"
            placeholder={t('home.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {showAll && query.trim() && (
        <p className="recent-trips__count" role="status">
          {found.length === 0 ? t('home.searchNone') : t('home.searchCount').replace('{count}', String(found.length))}
        </p>
      )}
      <TripList trips={found} stations={stations} onSelect={onOpenTrip} />
      {trips.length > RECENT_COUNT && (
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            setShowAll(!showAll)
            setQuery('')
          }}
        >
          {showAll ? t('home.showLess') : t('home.showAll').replace('{count}', String(trips.length))}
        </button>
      )}
    </>
  )
}
