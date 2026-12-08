import { useId, useState } from 'react'
import { matchCity, type GeocodeMatch } from '../../api/transitous'
import { useStationSearch } from '../../hooks/useStationSearch'
import { useI18n } from '../../i18n/context'
import './StationSearch.css'

interface StationSearchProps {
  label: string
  value: GeocodeMatch | null
  onChange: (station: GeocodeMatch | null) => void
}

/** Text field with live stop suggestions from Transitous. */
export function StationSearch({ label, value, onChange }: StationSearchProps) {
  const { t, locale } = useI18n()
  const id = useId()
  const [query, setQuery] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  const { results, status } = useStationSearch(open ? query : '', locale)

  const choose = (match: GeocodeMatch) => {
    onChange(match)
    setQuery(match.name)
    setOpen(false)
  }

  const message =
    status === 'loading' && results.length === 0 ? t('add.searching')
    : status === 'offline' ? t('add.offline')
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
        onFocus={() => setOpen(true)}
      />
      {open && (results.length > 0 || message) && (
        <ul id={`${id}-list`} className="station-search__results" role="listbox">
          {message && <li className="station-search__message">{message}</li>}
          {results.map((match) => (
            <li key={match.id} role="option" aria-selected={value?.id === match.id}>
              <button type="button" className="station-search__option" onClick={() => choose(match)}>
                <span className="station-search__name">{match.name}</span>
                <span className="station-search__meta">
                  {[matchCity(match), match.country].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
