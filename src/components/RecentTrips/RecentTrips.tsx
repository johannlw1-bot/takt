import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSettled } from '../../hooks/useSettled'
import { useSlashToSearch } from '../../hooks/useSlashToSearch'
import { useI18n } from '../../i18n/context'
import { reducedMotion } from '../../lib/motion'
import { searchTrips } from '../../lib/tripSearch'
import { hasLeft } from '../../lib/upcoming'
import type { Station, Trip } from '../../types/transit'
import { TripList } from '../TripList/TripList'
import './RecentTrips.css'

/** Recent trips shown before "show all". */
const RECENT_COUNT = 5
/** Rows per page of the whole list. */
const PAGE = 100
/** Typing pause after which the result count is announced. */
const ANNOUNCE_AFTER_MS = 700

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
  // The whole list draws in pages: hundreds of rows at once took a noticeable moment.
  const [limit, setLimit] = useState(PAGE)
  // After "show more", keyboard focus moves to the first new row (the button itself moved far down).
  const rowsRef = useRef<HTMLDivElement>(null)
  const focusRow = useRef<number | null>(null)
  useEffect(() => {
    if (focusRow.current == null) return
    rowsRef.current?.querySelectorAll<HTMLElement>('.trip-row')[focusRow.current]?.focus()
    focusRow.current = null
  }, [limit])
  const listRef = useRef<HTMLLabelElement>(null)
  const [handled, setHandled] = useState<number | undefined>(undefined)
  if (search && search.nonce !== handled) {
    setHandled(search.nonce)
    setShowAll(true)
    setQuery(search.query)
    setLimit(PAGE)
  }
  // Bring the search into view once it's opened from elsewhere.
  useEffect(() => {
    if (handled != null) listRef.current?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [handled])
  // "/" opens the whole list and puts the cursor in its search (keyboard users).
  const [slash, setSlash] = useState(0)
  useSlashToSearch(
    rowsRef,
    useCallback(() => {
      setShowAll(true)
      setSlash((n) => n + 1)
    }, []),
  )
  useEffect(() => {
    if (slash) listRef.current?.querySelector('input')?.focus()
  }, [slash])
  const recent = useMemo(() => (now ? trips.filter((trip) => hasLeft(trip, now)) : trips).slice(0, RECENT_COUNT), [trips, now])
  const found = useMemo(() => (showAll ? searchTrips(trips, stations, query) : recent), [showAll, trips, stations, query, recent])

  const countText =
    showAll && query.trim() ? (found.length === 0 ? t('home.searchNone') : t('home.searchCount').replace('{count}', String(found.length))) : ''
  const spokenCount = useSettled(countText, ANNOUNCE_AFTER_MS)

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
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(PAGE)
            }}
          />
        </label>
      )}
      {/* The search understands more than names: show it while the field is empty. */}
      {showAll && !query.trim() && (
        <div className="recent-trips__tip" role="group" aria-label={t('home.searchTip')}>
          {t('home.searchExamples')
            .split('|')
            .map((example) => (
              <button key={example} type="button" className="recent-trips__example" onClick={() => setQuery(example)}>
                {example}
              </button>
            ))}
        </div>
      )}
      {countText && <p className="recent-trips__count">{countText}</p>}
      {/* Screen readers hear the count once typing pauses, not after every key. */}
      <p className="sr-only" role="status">
        {spokenCount}
      </p>
      <div ref={rowsRef} className="recent-trips__rows">
        <TripList trips={found.length > limit ? found.slice(0, limit) : found} stations={stations} onSelect={onOpenTrip} />
      </div>
      {found.length > limit && (
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            focusRow.current = limit
            setLimit(limit + PAGE)
          }}
        >
          {t('home.showMore').replace('{count}', String(Math.min(PAGE, found.length - limit)))}
        </button>
      )}
      {trips.length > recent.length && (
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => {
            setShowAll(!showAll)
            setQuery('')
            setLimit(PAGE)
          }}
        >
          {showAll ? t('home.showLess') : t('home.showAll').replace('{count}', String(trips.length))}
        </button>
      )}
    </>
  )
}
