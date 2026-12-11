import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { wrappedYear } from './wrapped'

const st = (id: string, lat: number, lon: number): Station => ({ id, name: id, lat, lon, country: 'AT', tz: 'Europe/Vienna' })
const stations = new Map([st('villach', 46.6189, 13.8481), st('wien', 48.1851, 16.3762)].map((s) => [s.id, s]))
const trip = (departure: string, source: Trip['source'] = 'manual'): Trip => ({
  mode: 'train',
  line: 'RJX 638',
  originId: 'villach',
  destinationId: 'wien',
  departure,
  arrival: new Date(Date.parse(departure) + 3.5 * 3600_000).toISOString(),
  legs: [{ mode: 'train', line: 'RJX 638', fromId: 'villach', toId: 'wien', departure }],
  source,
  createdAt: departure,
})

describe('year in review', () => {
  it('sums up one calendar year (local time) and ignores demo trips', () => {
    const trips = [
      trip('2026-03-02T06:30:00Z'), // Monday, 07:30 in Vienna
      trip('2026-03-09T06:30:00Z'), // Monday
      trip('2026-12-31T23:30:00Z'), // already 2027 in Vienna
      trip('2026-05-05T06:30:00Z', 'demo'),
    ]
    const y = wrappedYear(trips, stations, 2026)!
    expect(y.stats.summary.trips).toBe(2)
    expect(y.tracks).toHaveLength(2)
    expect(y.type).toBe('morning')
    expect(y.busiestWeekday).toBe(0)
    expect(y.stats.topLines[0]).toMatchObject({ line: 'RJX 638', count: 2 })
    expect(wrappedYear(trips, stations, 2027)?.stats.summary.trips).toBe(1)
  })

  it('is null for a year without trips', () => {
    expect(wrappedYear([trip('2026-03-02T06:30:00Z', 'demo')], stations, 2026)).toBeNull()
  })
})
