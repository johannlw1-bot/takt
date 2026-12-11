import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { frequentRoutes } from './frequentRoutes'

const trip = (o: string, d: string, departure: string, source: Trip['source'] = 'manual') => ({ originId: o, destinationId: d, departure, source }) as Trip

describe('frequentRoutes', () => {
  const trips = [
    trip('vil', 'wien', '2026-01-01'),
    trip('vil', 'wien', '2026-01-02'),
    trip('vil', 'wien', '2026-01-03'),
    trip('wien', 'vil', '2026-01-04'),
    trip('wien', 'vil', '2026-01-09'),
    trip('vil', 'spi', '2026-01-05'),
    trip('vil', 'spi', '2026-01-06'),
    trip('vil', 'kla', '2026-01-07'),
    trip('kla', 'kla', '2026-01-08'),
    trip('kla', 'kla', '2026-01-08'),
    trip('gra', 'wien', '2026-01-01', 'demo'),
    trip('gra', 'wien', '2026-01-02', 'demo'),
  ]

  it('ranks directed routes by count, then by the latest ride', () => {
    expect(frequentRoutes(trips)).toEqual([
      { originId: 'vil', destinationId: 'wien', count: 3 },
      { originId: 'wien', destinationId: 'vil', count: 2 },
      { originId: 'vil', destinationId: 'spi', count: 2 },
    ])
  })

  it('skips one-offs, round trips to the same stop and demo trips', () => {
    const ids = frequentRoutes(trips, 10).map((r) => `${r.originId}>${r.destinationId}`)
    expect(ids).not.toContain('vil>kla')
    expect(ids).not.toContain('kla>kla')
    expect(ids).not.toContain('gra>wien')
  })
})
