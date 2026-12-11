import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { db } from '../db/db'
import { searchLocalStops } from '../providers/stops/localStops'
import { mergeStops, rankStops } from '../providers/stops/merge'
import { searchStops } from '../providers/stops/searchStops'
import type { StopCandidate } from '../providers/types'
import { useKnownPosition } from './useKnownPosition'

export type SearchStatus = 'idle' | 'loading' | 'done' | 'offline' | 'error'

/** Fair use of the public instances: wait for a pause in typing, and at least 2 characters. */
const DEBOUNCE_MS = 350
const MIN_CHARS = 2
const MAX_RESULTS = 8

interface SearchState {
  text: string
  results: StopCandidate[]
  status: SearchStatus
}

/**
 * Debounced stop search over all stop sources (Transitous + OpenStreetMap), plus the stations of
 * the user's own trips: those show at once, and they are all there is offline. Cancels outdated
 * requests.
 */
export function useStationSearch(query: string, language: string) {
  const text = query.trim()
  const active = text.length >= MIN_CHARS
  const near = useKnownPosition()
  const [state, setState] = useState<SearchState>({ text: '', results: [], status: 'idle' })
  const saved = useLiveQuery(() => db.stations.toArray(), [])
  const local = useMemo(() => (active && saved ? searchLocalStops(text, saved, near) : []), [active, saved, text, near])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      if (!navigator.onLine) return setState({ text, results: [], status: 'offline' })
      setState((prev) => ({ ...prev, text, status: 'loading' }))
      searchStops(text, { language, near }, controller.signal)
        .then(({ stops }) => setState({ text, results: stops, status: 'done' }))
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setState({ text, results: [], status: navigator.onLine ? 'error' : 'offline' })
          console.warn('Station search failed', err)
        })
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [active, text, language, near])

  // Too short a query → nothing to show; keep previous results visible while typing on.
  if (!active) return { results: [], status: 'idle' as const }
  const current = state.text === text
  const online = current ? state.results : []
  const results = local.length === 0 ? state.results : rankStops(mergeStops([local, online]), text, near).slice(0, MAX_RESULTS)
  return { results, status: current ? state.status : ('loading' as const) }
}
