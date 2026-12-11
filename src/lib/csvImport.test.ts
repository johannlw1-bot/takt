import { describe, expect, it } from 'vitest'
import type { StopCandidate } from '../providers/types'
import type { Station, Trip } from '../types/transit'
import { importCsvTrips, SEARCH_GAP_MS } from './csvImport'
import type { CsvTrip } from './csvTrips'

const stop = (name: string, lat: number, lon: number): StopCandidate => ({ id: `id-${name}`, name, lat, lon, tz: 'Europe/Vienna', kind: 'station', sources: ['transitous'], relevance: 1, transitousId: `id-${name}` })
const STOPS: Record<string, StopCandidate> = { Villach: stop('Villach', 46.6, 13.8), Wien: stop('Wien', 48.2, 16.4) }
const SPITTAL_BUS: StopCandidate = { ...stop('Spittal Bus', 46.8, 13.5), modes: ['bus'] }
const SPITTAL_TRAIN: StopCandidate = { ...stop('Spittal Bahnhof', 46.8, 13.49), modes: ['train', 'bus'] }
const row = (from: string, to: string, departureTime = '07:33'): CsvTrip => ({ line: 2, from, to, date: '2026-03-02', departureTime, mode: 'train', note: 'x' })

function deps() {
  const saved: Trip[] = []
  const waits: number[] = []
  const searched: string[] = []
  return {
    saved,
    waits,
    searched,
    deps: {
      findStops: async (name: string) => (searched.push(name), name === 'Spittal' ? [SPITTAL_BUS, SPITTAL_TRAIN] : STOPS[name] ? [STOPS[name]] : []),
      resolve: async (s: StopCandidate) => s,
      save: async (trip: Trip) => (saved.push(trip), saved.length),
      saved: async () => ({ trips: [...saved], stations: new Map<string, Station>() }),
      wait: async (ms: number) => void waits.push(ms),
    },
  }
}

describe('csv import', () => {
  it('searches each name once, politely, and saves the trips with their note', async () => {
    const d = deps()
    const progress: number[] = []
    const result = await importCsvTrips([row('Villach', 'Wien'), row('Wien', 'Villach', '17:00'), row('Villach', 'Atlantis')], d.deps, (done) => progress.push(done), new AbortController().signal)
    expect(d.searched).toEqual(['Villach', 'Wien', 'Atlantis'])
    expect(d.waits).toEqual([SEARCH_GAP_MS, SEARCH_GAP_MS])
    expect(progress).toEqual([1, 2, 3])
    expect(result).toEqual({ imported: 2, duplicates: 0, unknown: ['Atlantis'] })
    expect(d.saved[0]).toMatchObject({ source: 'manual', note: 'x', departure: '2026-03-02T06:33:00.000Z' })
  })

  it('picks the stop that serves the row\'s mode', async () => {
    const d = deps()
    await importCsvTrips([row('Villach', 'Spittal')], d.deps, () => {}, new AbortController().signal)
    expect(d.saved[0].destinationId).toBe('id-Spittal Bahnhof')
  })

  it('leaves out trips that are already saved, also twice in one file', async () => {
    const d = deps()
    const result = await importCsvTrips([row('Villach', 'Wien'), row('Villach', 'Wien')], d.deps, () => {}, new AbortController().signal)
    expect(result).toMatchObject({ imported: 1, duplicates: 1 })
  })
})
