import { useMemo } from 'react'
import { useI18n } from '../../i18n/context'
import { dateLocale, shortStationName } from '../../lib/format'
import { zonedParts } from '../../lib/timezone'
import { searchTrips } from '../../lib/tripSearch'
import type { Station, Trip } from '../../types/transit'
import './SearchExamples.css'

/** Pills shown at most. */
const SHOWN = 6

interface SearchExamplesProps {
  /** Newest first. */
  trips: Trip[]
  stations: Map<string, Station>
  onPick: (query: string) => void
}

/**
 * What the search understands, as one-tap pills – only ones that find something among your trips.
 * The place and the month come from them (stations keep their local names, so a fixed "to vienna"
 * would find nothing for many people).
 */
export function SearchExamples({ trips, stations, onPick }: SearchExamplesProps) {
  const { t, locale } = useI18n()
  const examples = useMemo(() => {
    const counts = new Map<string, number>()
    for (const trip of trips) counts.set(trip.destinationId, (counts.get(trip.destinationId) ?? 0) + 1)
    const topId = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]
    const place = topId ? shortStationName(stations.get(topId)?.name ?? '').split(/\s+/)[0].toLowerCase() : ''
    const newest = trips[0]
    const date = newest && zonedParts(newest.departure, stations.get(newest.originId)?.tz).date
    const month = date
      ? new Intl.DateTimeFormat(dateLocale(locale), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date.slice(0, 7)}-15T12:00:00Z`)).toLowerCase()
      : ''
    return (
      t('home.searchExamples')
        .split('|')
        .map((example) => example.replace('{month}', month).replace('{place}', place))
        .filter((example) => !/\{|^\S+ $/.test(example) && example.trim())
        // Only examples that find something among your own trips.
        .filter((example) => searchTrips(trips, stations, example).length > 0)
        .slice(0, SHOWN)
    )
  }, [trips, stations, t, locale])

  return (
    <div className="search-examples" role="group" aria-label={t('home.searchTip')}>
      {examples.map((example) => (
        <button key={example} type="button" className="search-examples__pill" onClick={() => onPick(example)}>
          {example}
        </button>
      ))}
    </div>
  )
}
