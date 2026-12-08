import { isDuplicate, mergeStops, rankStops } from './merge'
import { photonStops } from './photonStops'
import { transitousStopsNear, transitousStops } from './transitousStops'
import type { StopCandidate, StopSearchContext, StopSearchProvider } from '../types'

export const STOP_PROVIDERS: StopSearchProvider[] = [transitousStops, photonStops]

const MAX_RESULTS = 8
/** A source that takes longer than this is skipped for this query (the others still answer). */
export const SOURCE_TIMEOUT_MS = 6000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout after ${ms} ms`)), ms)
    promise.then(
      (v) => (clearTimeout(timer), resolve(v)),
      (e) => (clearTimeout(timer), reject(e)),
    )
  })
}

export interface StopSearchResult {
  stops: StopCandidate[]
  /** Sources that failed (the others still count). */
  failed: string[]
}

/**
 * Ask every source in parallel, merge, drop duplicates, rank. One failing source is not an
 * error as long as another answers; only when all fail does the caller get an exception.
 */
export async function searchStops(
  text: string,
  ctx: StopSearchContext,
  signal?: AbortSignal,
  providers: StopSearchProvider[] = STOP_PROVIDERS,
  timeoutMs = SOURCE_TIMEOUT_MS,
): Promise<StopSearchResult> {
  const settled = await Promise.allSettled(providers.map((p) => withTimeout(p.search(text, ctx, signal), timeoutMs)))
  const lists = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  const failed = providers.filter((_, i) => settled[i].status === 'rejected').map((p) => p.source)
  if (lists.length === 0) throw (settled[0] as PromiseRejectedResult).reason
  return { stops: rankStops(mergeStops(lists), text, ctx.near).slice(0, MAX_RESULTS), failed }
}

/**
 * Before a stop is used: a stop only OpenStreetMap knows gets the nearest Transitous stop as its
 * timetable identity (when it is the same place) and, in any case, a time zone.
 */
export async function resolveStop(stop: StopCandidate, signal?: AbortSignal): Promise<StopCandidate> {
  if (stop.transitousId && stop.tz) return stop
  try {
    const nearby = await transitousStopsNear(stop.lat, stop.lon, signal)
    const same = nearby.find((n) => isDuplicate(n, stop))
    const tz = stop.tz ?? same?.tz ?? nearby[0]?.tz
    return same ? { ...stop, id: same.id, transitousId: same.transitousId, tz, sources: [...new Set([...stop.sources, 'transitous' as const])] } : { ...stop, tz }
  } catch {
    // Offline or failed: the stop still works for manual trips (times in the device's zone).
    return stop
  }
}
