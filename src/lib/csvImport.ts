import type { StopCandidate } from '../providers/types'
import type { Station, Trip } from '../types/transit'
import type { CsvTrip } from './csvTrips'
import { findDuplicate } from './duplicates'
import { buildManualTrip } from './manualTrip'

/** Fair use: at most one stop search per second. */
export const SEARCH_GAP_MS = 1100

export interface CsvImportDeps {
  /** Stops for a name, best first. */
  findStops: (name: string, signal: AbortSignal) => Promise<StopCandidate[]>
  /** Complete a chosen stop (time zone, timetable id). */
  resolve: (stop: StopCandidate, signal: AbortSignal) => Promise<StopCandidate>
  save: (trip: Trip, stations: Station[]) => Promise<number>
  saved: () => Promise<{ trips: Trip[]; stations: Map<string, Station> }>
  wait: (ms: number) => Promise<void>
}

export interface CsvImportResult {
  imported: number
  duplicates: number
  /** Station names nobody found. */
  unknown: string[]
}

/**
 * Turn read rows into saved trips: each distinct station name is searched once (one request a
 * second), trips already saved (same time, same place) are left out, the rest saved as manual trips.
 */
export async function importCsvTrips(
  rows: CsvTrip[],
  deps: CsvImportDeps,
  onProgress: (done: number, total: number) => void,
  signal: AbortSignal,
): Promise<CsvImportResult> {
  const names = [...new Set(rows.flatMap((r) => [r.from, r.to]))]
  // "Spittal-Millstättersee" by train is the station, not the bus stop of the same name.
  const modeOf = (name: string) => rows.find((r) => r.from === name || r.to === name)!.mode
  const found = new Map<string, StopCandidate | null>()
  for (const [i, name] of names.entries()) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    if (i > 0) await deps.wait(SEARCH_GAP_MS)
    const stops = await deps.findStops(name, signal).catch(() => [])
    const best = stops.find((s) => s.modes?.includes(modeOf(name))) ?? stops[0]
    found.set(name, best ? await deps.resolve(best, signal).catch(() => best) : null)
    onProgress(i + 1, names.length)
  }

  const { trips: existing, stations } = await deps.saved()
  const result: CsvImportResult = { imported: 0, duplicates: 0, unknown: names.filter((n) => !found.get(n)) }
  for (const row of rows) {
    const from = found.get(row.from)
    const to = found.get(row.to)
    if (!from || !to) continue
    const built = buildManualTrip({ from, to, mode: row.mode, date: row.date, departureTime: row.departureTime, arrivalTime: row.arrivalTime, line: row.lineName })
    const trip: Trip = { ...built.trip, note: row.note }
    for (const s of built.stations) stations.set(s.id, s)
    if (findDuplicate(trip, existing, stations)) {
      result.duplicates++
      continue
    }
    trip.id = await deps.save(trip, built.stations)
    existing.push(trip)
    result.imported++
  }
  return result
}
