import { useId, useState } from 'react'
import { useRecentStops } from '../../hooks/useRecentStops'
import { useStationSearch } from '../../hooks/useStationSearch'
import { useI18n } from '../../i18n/context'
import { countryName } from '../../lib/format'
import { resolveStop } from '../../providers/stops/searchStops'
import type { StopCandidate } from '../../providers/types'
import { SearchAttribution } from './SearchAttribution'
import './StationSearch.css'

interface StationSearchProps {
  label: string
  value: StopCandidate | null
  onChange: (station: StopCandidate | null) => void
}

/** Text field with live stop suggestions from Transitous and OpenStreetMap, and your own stations. */
export function StationSearch({ label, value, onChange }: StationSearchProps) {
  const { t, locale } = useI18n()
  const id = useId()
  const [query, setQuery] = useState(value?.name ?? '')
  // A stop set from outside (a "your routes" shortcut) shows its name; typing clears the value, not the text.
  const [shownValue, setShownValue] = useState(value)
  if (value !== shownValue) {
    setShownValue(value)
    if (value) setQuery(value.name)
  }
  const [open, setOpen] = useState(false)
  const search = useStationSearch(open ? query : '', locale)
  // An empty field offers your recent stations (also offline).
  const recent = useRecentStops()
  // Only while the field has focus, so moving to the next field doesn't leave a list open.
  const [focused, setFocused] = useState(false)
  const showRecent = open && focused && search.status === 'idle' && query.trim().length < 2 && recent.length > 0
  const results = showRecent ? recent : search.results
  const status = search.status

  const choose = async (stop: StopCandidate) => {
    setQuery(stop.name)
    setOpen(false)
    onChange(stop)
    // A stop only OpenStreetMap knows: attach its timetable twin and time zone (quietly, if online).
    if (!stop.transitousId || !stop.tz) {
      const resolved = await resolveStop(stop)
      if (resolved !== stop) onChange(resolved)
    }
  }

  const message =
    status === 'loading' && results.length === 0 ? t('add.searching')
    : status === 'offline' ? t(results.length > 0 ? 'add.offlineLocal' : 'add.offline')
    : status === 'error' ? t('add.error')
    : status === 'done' && results.length === 0 ? t('add.noStations')
    : null

  return (
    <div className="station-search">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field-input"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={t('add.stationPlaceholder')}
        value={query}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={`${id}-list`}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          if (value) onChange(null)
        }}
        onFocus={() => {
          setOpen(true)
          setFocused(true)
        }}
        // Later than the tap on a suggestion (Safari doesn't focus buttons, so blur comes first).
        onBlur={() => setTimeout(() => setFocused(false), 250)}
      />
      {/* Screen readers hear "searching", "offline", "no stations" without leaving the field. */}
      <p className="sr-only" role="status">{open ? message : null}</p>
      {open && (results.length > 0 || message) && (
        <ul id={`${id}-list`} className="station-search__results" role="listbox">
          {message && <li className="station-search__message">{message}</li>}
          {showRecent && <li className="station-search__message">{t('add.recent')}</li>}
          {results.map((stop) => (
            <li key={stop.id} role="option" aria-selected={value?.id === stop.id}>
              <button type="button" className="station-search__option" onClick={() => void choose(stop)}>
                <span className="station-search__name">{stop.name}</span>
                <span className="station-search__meta">
                  {[stop.city, stop.country && countryName(stop.country, locale)].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
          {results.length > 0 && !showRecent && (
            <li className="station-search__attribution">
              <SearchAttribution />
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
