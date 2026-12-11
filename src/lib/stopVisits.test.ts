import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { stopVisits } from './stopVisits'

const trip = (departure: string, from: string, to: string, through: { id: string; name: string }[] = [], source: Trip['source'] = 'manual') =>
  ({
    source,
    departure,
    originId: from,
    destinationId: to,
    mode: 'train',
    createdAt: departure,
    legs: [{ mode: 'train', fromId: from, toId: to, departure, stops: through.map((s) => ({ ...s, lat: 0, lon: 0 })) }],
  }) as unknown as Trip

describe('stopVisits', () => {
  const trips = [
    trip('2026-03-02T07:00:00Z', 'vil', 'wien'),
    trip('2026-01-10T07:00:00Z', 'wien', 'vil'),
    trip('2026-05-01T07:00:00Z', 'vil', 'spittal', [{ id: 'other-id', name: 'Feistritz/Drau' }]),
    trip('2026-06-01T07:00:00Z', 'vil', 'wien', [], 'demo'),
  ]

  it('counts trips that get on, off or ride through, with first and last', () => {
    expect(stopVisits(trips, { id: 'vil', name: 'Villach Hbf' })).toEqual({ count: 3, first: '2026-01-10T07:00:00Z', last: '2026-05-01T07:00:00Z' })
    // A stop passed on the way, matched by name when its id comes from another source.
    expect(stopVisits(trips, { id: 'feistritz', name: 'Feistritz/Drau' })?.count).toBe(1)
  })

  it('is null for a stop never visited, demo trips aside', () => {
    expect(stopVisits(trips, { id: 'graz', name: 'Graz Hbf' })).toBeNull()
  })
})
