import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { recentStations } from './recentStops'

const stations = new Map<string, Station>(['a', 'b', 'c', 'd'].map((id) => [id, { id, name: id.toUpperCase(), lat: 0, lon: 0 }]))
const trip = (from: string, to: string, departure: string, source: Trip['source'] = 'manual'): Trip => ({
  mode: 'bus',
  originId: from,
  destinationId: to,
  departure,
  legs: [{ mode: 'bus', fromId: from, toId: to, departure }],
  source,
  createdAt: departure,
})

describe('recent stations', () => {
  it('most recently used first, demo trips and unknown stations left out', () => {
    const recent = recentStations(
      [trip('a', 'b', '2026-01-01T08:00:00Z'), trip('c', 'a', '2026-03-01T08:00:00Z'), trip('d', 'x', '2026-06-01T08:00:00Z', 'demo')],
      stations,
    )
    // C and A were both last used on 1 March; A more often, so first.
    expect(recent.map((s) => s.id)).toEqual(['a', 'c', 'b'])
  })

  it('keeps to the limit', () => {
    expect(recentStations([trip('a', 'b', '2026-01-01T08:00:00Z'), trip('c', 'd', '2026-01-02T08:00:00Z')], stations, 2)).toHaveLength(2)
  })
})
