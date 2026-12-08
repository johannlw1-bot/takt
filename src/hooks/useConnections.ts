import { useCallback, useRef, useState } from 'react'
import type { MotisItinerary } from '../api/transitous'
import { mergeItineraries } from '../providers/timetable/timeLogic'
import { TIMETABLE_PROVIDERS } from '../providers/timetable/transitousTimetable'
import type { TimetableQuery } from '../providers/types'

/** 'none': the sources answered, but have no connection; 'outside-window': no data for that date. */
export type ConnectionStatus = 'idle' | 'loading' | 'done' | 'none' | 'outside-window' | 'offline' | 'error'

interface State {
  itineraries: MotisItinerary[]
  status: ConnectionStatus
  earlier?: string
  later?: string
  /** Dates the timetable covers, when the asked date is outside them. */
  window?: { from: string; to: string }
}

/**
 * Connection search over the timetable providers (first one with connections wins). Requests only
 * happen on explicit user action: search, "Früher", "Später".
 */
export function useConnections() {
  const [state, setState] = useState<State>({ itineraries: [], status: 'idle' })
  const query = useRef<TimetableQuery | null>(null)
  const controller = useRef<AbortController | null>(null)

  const run = useCallback(async (q: TimetableQuery, page?: 'earlier' | 'later') => {
    if (!navigator.onLine) return setState((s) => ({ ...s, status: 'offline' }))
    controller.current?.abort()
    const ctrl = (controller.current = new AbortController())
    setState((s) => ({ ...s, status: 'loading' }))
    try {
      for (const provider of TIMETABLE_PROVIDERS) {
        const result = await provider.plan(q, ctrl.signal)
        if (result.kind === 'outside-window') {
          if (!page) setState({ itineraries: [], status: 'outside-window', window: result.window })
          else setState((s) => ({ ...s, status: 'done', [page]: undefined }))
          continue
        }
        setState((s) => {
          const itineraries = mergeItineraries(page ? s.itineraries : [], result.itineraries)
          return {
            itineraries,
            status: itineraries.length > 0 ? 'done' : 'none',
            // A page keeps the other direction's cursor; a new search takes both.
            earlier: page === 'later' ? s.earlier : result.earlier,
            later: page === 'earlier' ? s.later : result.later,
          }
        })
        return
      }
    } catch (err) {
      if (ctrl.signal.aborted) return
      setState((s) => ({ ...s, status: navigator.onLine ? 'error' : 'offline' }))
      console.warn('Connection search failed', err)
    }
  }, [])

  const search = useCallback(
    (q: TimetableQuery) => {
      query.current = q
      setState({ itineraries: [], status: 'idle' })
      return run(q)
    },
    [run],
  )

  const loadPage = useCallback(
    (page: 'earlier' | 'later') => {
      const cursor = state[page]
      if (query.current && cursor) return run({ ...query.current, pageCursor: cursor }, page)
    },
    [run, state],
  )

  return { ...state, search, loadEarlier: () => loadPage('earlier'), loadLater: () => loadPage('later') }
}
