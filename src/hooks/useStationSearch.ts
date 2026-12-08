import { useEffect, useState } from 'react'
import { geocodeStops, type GeocodeMatch } from '../api/transitous'

export type SearchStatus = 'idle' | 'loading' | 'done' | 'offline' | 'error'

const DEBOUNCE_MS = 300
const MIN_CHARS = 2

interface SearchState {
  text: string
  results: GeocodeMatch[]
  status: SearchStatus
}

/** Debounced stop search against Transitous. Cancels outdated requests; results are cached by the client. */
export function useStationSearch(query: string, language: string) {
  const text = query.trim()
  const active = text.length >= MIN_CHARS
  const [state, setState] = useState<SearchState>({ text: '', results: [], status: 'idle' })

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      if (!navigator.onLine) return setState({ text, results: [], status: 'offline' })
      setState((prev) => ({ ...prev, text, status: 'loading' }))
      geocodeStops(text, language, controller.signal)
        .then((matches) => {
          const results = matches.filter((m) => m.type === 'STOP').slice(0, 6)
          setState({ text, results, status: 'done' })
        })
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
  }, [active, text, language])

  // Too short a query → nothing to show; keep previous results visible while typing on.
  if (!active) return { results: [], status: 'idle' as const }
  return { results: state.results, status: state.text === text ? state.status : ('loading' as const) }
}
