import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { enrichTrip } from './enrich'

const stations = new Map<string, Station>([
  ['a', { id: 'a', name: 'Döbriach Seezentrum', lat: 46.77, lon: 13.65 }],
  ['b', { id: 'b', name: 'Spittal-Millstättersee Bahnhof', lat: 46.8, lon: 13.5 }],
])
const trip: Trip = {
  mode: 'bus',
  originId: 'a',
  destinationId: 'b',
  departure: '2026-10-03T05:12:00Z',
  legs: [{ mode: 'bus', fromId: 'a', toId: 'b', departure: '2026-10-03T05:12:00Z' }],
  source: 'manual',
  createdAt: '2026-12-10T22:00:00Z',
}

afterEach(() => vi.unstubAllGlobals())

describe('enrichTrip', () => {
  it('reports a day outside the loaded timetables as not found, not as an error', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('fetch', async () =>
      new Response('{"error":"query time 2026-10-03 is outside of loaded timetable window [2026-11-30 00:00, 2027-01-14 00:00]"}', { status: 400 }),
    )
    expect(await enrichTrip(trip, stations)).toEqual({ status: 'not-found' })
    expect(warn).not.toHaveBeenCalled()
  })

  it('still reports other server errors as errors', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('fetch', async () => new Response('boom', { status: 500 }))
    expect(await enrichTrip({ ...trip, departure: '2026-10-04T05:12:00Z' }, stations)).toEqual({ status: 'error' })
  })
})
