import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { likeYesterday } from './likeYesterday'

// Device-local times: the test builds them the same way the app reads them.
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).toISOString()
const trip = (id: number, departure: string, over: Partial<Trip> = {}) =>
  ({ id, source: 'manual', originId: 'a', destinationId: 'b', departure, legs: [], ...over }) as Trip

describe('likeYesterday', () => {
  const now = new Date(2026, 11, 11, 7, 30)

  it("offers yesterday's trip nearest to this time of day", () => {
    const early = trip(1, at(10, 6, 30))
    const near = trip(2, at(10, 7, 43))
    expect(likeYesterday([early, near], now)?.id).toBe(2)
  })

  it('not when it is far from now, not yesterday, already logged today, or a demo', () => {
    expect(likeYesterday([trip(1, at(10, 17, 0))], now)).toBeNull()
    expect(likeYesterday([trip(1, at(9, 7, 30))], now)).toBeNull()
    expect(likeYesterday([trip(1, at(10, 7, 30)), trip(2, at(11, 7, 0))], now)).toBeNull()
    expect(likeYesterday([trip(1, at(10, 7, 30), { source: 'demo' })], now)).toBeNull()
  })
})
