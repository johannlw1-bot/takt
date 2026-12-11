import type { Trip } from '../types/transit'
import type { EnrichResult } from './enrich'
import { needsDetails } from './stops'

/** Fair use: one trip (one timetable query, maybe a routing query) a second. */
export const ENRICH_GAP_MS = 1100

/** Trips still drawn as a dashed line: no track for some leg, and not yet from the timetable. */
export const missingRoute = (trip: Trip) => trip.id != null && needsDetails(trip) && trip.legs.some((leg) => !leg.geometry)

export interface EnrichAllDeps {
  enrich: (trip: Trip, signal: AbortSignal) => Promise<EnrichResult>
  /** The best line for a trip (timetable track → road routing → stops → arc). */
  shape: (trip: Trip, signal: AbortSignal) => Promise<Trip>
  update: (id: number, trip: Trip) => Promise<void>
  wait: (ms: number) => Promise<void>
}

export interface EnrichAllResult {
  improved: number
  unchanged: number
  /** Stopped early: the connection is gone (the rest stays as it was). */
  offline: boolean
}

/**
 * Complete many trips one after another, politely: the timetable match first (stops and track),
 * else at least the road route. Each trip is saved as soon as it is better; stops when offline.
 */
export async function enrichAll(
  trips: Trip[],
  deps: EnrichAllDeps,
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal,
): Promise<EnrichAllResult> {
  const result: EnrichAllResult = { improved: 0, unchanged: 0, offline: false }
  for (const [i, trip] of trips.entries()) {
    if (signal.aborted) break
    if (i > 0) await deps.wait(ENRICH_GAP_MS)
    const found = await deps.enrich(trip, signal)
    if (found.status === 'offline') return { ...result, offline: true }
    const base = found.status === 'ok' ? found.trip : trip
    const shaped = await deps.shape(base, signal).catch(() => base)
    const better = found.status === 'ok' || shaped.legs.some((leg, j) => leg.geometry && !trip.legs[j]?.geometry)
    if (better) {
      await deps.update(trip.id!, shaped)
      result.improved++
    } else result.unchanged++
    onProgress(i + 1, trips.length)
  }
  return result
}
