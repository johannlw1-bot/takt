import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { personalRecords } from './records'

const tz = 'Europe/Vienna'
const stations = new Map<string, Station>([
  ['vil', { id: 'vil', name: 'Villach', lat: 46.6175, lon: 13.8492, tz }],
  ['wien', { id: 'wien', name: 'Wien', lat: 48.185, lon: 16.376, tz }],
  ['spi', { id: 'spi', name: 'Spittal', lat: 46.797, lon: 13.495, tz }],
])
const trip = (id: number, from: string, to: string, departure: string, arrival: string, source: Trip['source'] = 'manual'): Trip => ({
  id,
  mode: 'train',
  originId: from,
  destinationId: to,
  departure,
  arrival,
  legs: [{ mode: 'train', fromId: from, toId: to, departure, arrival }],
  source,
  createdAt: departure,
})

describe('personal records', () => {
  const trips = [
    trip(1, 'vil', 'wien', '2026-03-02T06:00:00Z', '2026-03-02T10:00:00Z'),
    trip(2, 'vil', 'spi', '2026-03-02T04:10:00Z', '2026-03-02T04:40:00Z'), // 05:10 local
    trip(3, 'spi', 'vil', '2026-03-02T23:40:00Z', '2026-03-03T00:10:00Z'), // 00:40 local, next day
    trip(4, 'spi', 'vil', '2026-03-05T12:00:00Z', '2026-03-05T12:30:00Z'),
  ]

  it('finds the furthest, the longest, the earliest and the latest', () => {
    const r = personalRecords(trips, stations)
    expect(r.find((x) => x.kind === 'longest')).toMatchObject({ trip: { id: 1 } })
    expect(r.find((x) => x.kind === 'longestTime')).toMatchObject({ trip: { id: 1 }, minutes: 240 })
    expect(r.find((x) => x.kind === 'earliest')).toMatchObject({ trip: { id: 2 }, time: '05:10' })
    // 00:40 counts as late, not early.
    expect(r.find((x) => x.kind === 'latest')).toMatchObject({ trip: { id: 3 }, time: '00:40' })
  })

  it('the busiest day counts local days', () => {
    expect(personalRecords(trips, stations).find((x) => x.kind === 'busiestDay')).toMatchObject({ date: '2026-03-02', count: 2 })
  })

  it('the best month has the most distance, once there are two months', () => {
    expect(personalRecords(trips, stations).find((x) => x.kind === 'bestMonth')).toBeUndefined()
    const april = [...trips, trip(5, 'vil', 'spi', '2026-04-01T08:00:00Z', '2026-04-01T08:30:00Z')]
    expect(personalRecords(april, stations).find((x) => x.kind === 'bestMonth')).toMatchObject({ month: '2026-03', count: 4 })
  })

  it('the longest pause counts whole days without a trip, from a week on', () => {
    expect(personalRecords(trips, stations).find((x) => x.kind === 'longestPause')).toBeUndefined()
    const later = [...trips, trip(5, 'vil', 'spi', '2026-03-20T08:00:00Z', '2026-03-20T08:30:00Z')]
    // Last trip before: 5 March; next: 20 March → 14 days in between.
    expect(personalRecords(later, stations).find((x) => x.kind === 'longestPause')).toMatchObject({ days: 14, from: { id: 4 }, to: { id: 5 } })
  })

  it('needs two real trips', () => {
    expect(personalRecords([trips[0], { ...trips[1], source: 'demo' }], stations)).toEqual([])
  })
})
