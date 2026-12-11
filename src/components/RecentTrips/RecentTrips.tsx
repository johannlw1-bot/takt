import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/context'
import { reducedMotion } from '../../lib/motion'
import { searchTrips } from '../../lib/tripSearch'
import { hasLeft } from '../../lib/upcoming'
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
  /** With a time: the short list skips trips still ahead (they're under "Coming up"). */
  now?: Date
  /** Open the whole list searching for this (a stop's "all trips"); a new nonce searches again. */
  search?: { query: string; nonce: number }
}

/** The newest trips; "show all" opens the whole list with a search over stops, lines and notes. */
export function RecentTrips({ trips, stations, onOpenTrip, now, search }: RecentTripsProps) {
  const { t } = useI18n()
  const [showAll, setShowAll] = useState(false)
  const [query, setQuery] = useState('')
  const listRef = useRef<HTMLLabelElement>(null)
  const [handled, setHandled] = useState<number | undefined>(undefined)
  if (search && search.nonce !== handled) {
    setHandled(search.nonce)
    setShowAll(true)
    setQuery(search.query)
  }
  // Bring the search into view once it's opened from elsewhere.
  useEffect(() => {
    if (handled != null) listRef.current?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [handled])
  const recent = useMemo(() => (now ? trips.filter((trip) => hasLeft(trip, now)) : trips).slice(0, RECENT_COUNT), [trips, now])
  const found = useMemo(() => (showAll ? searchTrips(trips, stations, query) : recent), [showAll, trips, stations, query, recent])

  return (
    <>
      {showAll && (
        <label ref={listRef} className="recent-trips__search">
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
      {trips.length > recent.length && (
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
