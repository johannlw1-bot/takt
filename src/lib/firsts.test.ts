import { describe, expect, it } from 'vitest'
import type { Station, Trip, TransportMode } from '../types/transit'
import { firstTimes } from './firsts'

const st = (id: string, country: string): Station => ({ id, name: id, lat: 0, lon: 0, country })
const stations = new Map([st('villach', 'AT'), st('wien', 'AT'), st('tarvis', 'IT'), st('udine', 'IT'), st('graz', 'AT')].map((s) => [s.id, s]))

let id = 0
const trip = (mode: TransportMode, from: string, to: string, departure: string, source: Trip['source'] = 'manual'): Trip => ({
  id: ++id,
  mode,
  originId: from,
  destinationId: to,
  departure,
  legs: [{ mode, fromId: from, toId: to, departure }],
  source,
  createdAt: departure,
})

describe('first times', () => {
  it('lists the first trip, then each new mode and country, oldest first', () => {
    const firsts = firstTimes(
      [
        trip('bus', 'tarvis', 'udine', '2026-05-01T08:00:00Z'),
        trip('train', 'villach', 'wien', '2026-01-01T08:00:00Z'),
        trip('train', 'wien', 'villach', '2026-01-02T08:00:00Z'),
        trip('tram', 'graz', 'graz', '2026-03-01T08:00:00Z'),
        trip('ferry', 'graz', 'graz', '2025-01-01T08:00:00Z', 'demo'), // demo trips never count
      ],
      stations,
    )
    expect(firsts.map((f) => [f.kind, f.at.slice(0, 10), 'mode' in f ? f.mode : 'country' in f ? f.country : ''])).toEqual([
      ['trip', '2026-01-01', ''],
      ['mode', '2026-03-01', 'tram'],
      ['mode', '2026-05-01', 'bus'],
      ['country', '2026-05-01', 'IT'],
    ])
  })

  it('a first trip abroad still lists the second country', () => {
    const firsts = firstTimes([trip('train', 'villach', 'tarvis', '2026-01-01T08:00:00Z')], stations)
    expect(firsts.map((f) => f.kind)).toEqual(['trip', 'country'])
    expect(firsts[1]).toMatchObject({ country: 'IT' })
  })

  it('nothing without trips', () => {
    expect(firstTimes([], stations)).toEqual([])
  })
})
