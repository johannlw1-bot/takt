import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { chronotype, dayArcs, minuteOfDay, partOfDay } from './dayClock'
import { toRides } from './stats'

const stations = new Map<string, Station>([
  ['vie', { id: 'vie', name: 'Wien Hbf', lat: 48.18, lon: 16.37, tz: 'Europe/Vienna' }],
  ['tyo', { id: 'tyo', name: 'Tōkyō', lat: 35.68, lon: 139.76, tz: 'Asia/Tokyo' }],
  ['kyo', { id: 'kyo', name: 'Kyoto', lat: 34.98, lon: 135.75, tz: 'Asia/Tokyo' }],
])

const trip = (from: string, to: string, departure: string, arrival?: string): Trip => ({
  mode: 'train',
  originId: from,
  destinationId: to,
  departure,
  arrival,
  legs: [{ mode: 'train', fromId: from, toId: to, departure, arrival }],
  source: 'manual',
  createdAt: departure,
})

describe('day clock', () => {
  it('reads the time on the departure stop\'s clock', () => {
    expect(minuteOfDay('2026-12-15T06:33:00Z', 'Europe/Vienna')).toBe(7 * 60 + 33)
    expect(minuteOfDay('2026-12-15T00:08:00Z', 'Asia/Tokyo')).toBe(9 * 60 + 8)
  })

  it('draws each ride from departure to arrival, also past midnight', () => {
    const rides = toRides(
      [
        trip('tyo', 'kyo', '2026-12-15T00:08:00Z', '2026-12-15T02:22:00Z'),
        trip('vie', 'vie', '2026-12-15T21:40:00Z', '2026-12-16T07:10:00Z'),
        trip('vie', 'vie', '2026-12-15T12:00:00Z'),
      ],
      stations,
    )
    expect(dayArcs(rides, stations)).toEqual([
      { start: 9 * 60 + 8, end: 11 * 60 + 22 },
      { start: 22 * 60 + 40, end: 22 * 60 + 40 + 570 },
      { start: 13 * 60, end: 13 * 60 + 12 },
    ])
  })

  it('names the part of the day most rides start in', () => {
    expect(partOfDay(5 * 60)).toBe('early')
    expect(partOfDay(23 * 60)).toBe('night')
    expect(chronotype([])).toBeNull()
    expect(chronotype([{ start: 7 * 60 + 30, end: 8 * 60 }, { start: 8 * 60, end: 9 * 60 }, { start: 18 * 60, end: 19 * 60 }])).toBe('morning')
    expect(chronotype([{ start: 23 * 60, end: 24 * 60 }])).toBe('night')
  })
})
