import { useRef, useState } from 'react'
import { db, saveTrip } from '../../db/db'
import { useI18n } from '../../i18n/context'
import { importCsvTrips, type CsvImportResult } from '../../lib/csvImport'
import { readCsvTrips, type CsvReadResult } from '../../lib/csvTrips'
import { keepData } from '../../lib/persist'
import { resolveStop, searchStops } from '../../providers/stops/searchStops'

export type CsvPhase =
  | { kind: 'pick' }
  | { kind: 'preview'; read: CsvReadResult }
  | { kind: 'running'; done: number; total: number }
  | { kind: 'done'; result: CsvImportResult; skipped: number }
  | { kind: 'failed' }

/** The CSV import as a small state machine: read the file, show it, then search stations and save. */
export function useCsvImport() {
  const { locale } = useI18n()
  const [phase, setPhase] = useState<CsvPhase>({ kind: 'pick' })
  const controller = useRef<AbortController | null>(null)

  const read = async (file: File) => setPhase({ kind: 'preview', read: readCsvTrips(await file.text()) })

  const run = async (csv: CsvReadResult) => {
    if (!navigator.onLine) return setPhase({ kind: 'failed' })
    const ctrl = new AbortController()
    controller.current = ctrl
    setPhase({ kind: 'running', done: 0, total: 1 })
    try {
      const result = await importCsvTrips(
        csv.trips,
        {
          findStop: async (name, signal) => {
            const best = (await searchStops(name, { language: locale }, signal)).stops[0]
            return best ? resolveStop(best, signal) : null
          },
          save: saveTrip,
          saved: async () => ({ trips: await db.trips.toArray(), stations: new Map((await db.stations.toArray()).map((s) => [s.id, s])) }),
          wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        },
        (done, total) => setPhase({ kind: 'running', done, total }),
        ctrl.signal,
      )
      if (result.imported > 0) void keepData()
      setPhase({ kind: 'done', result, skipped: csv.skipped.length })
    } catch {
      if (!ctrl.signal.aborted) setPhase({ kind: 'failed' })
    }
  }

  return { phase, read, run, cancel: () => controller.current?.abort(), reset: () => setPhase({ kind: 'pick' }) }
}
