import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { hasLeft, upcomingTrips } from './upcoming'

const trip = (departure: string, source: Trip['source'] = 'manual') => ({ departure, source }) as Trip
const now = new Date('2026-12-11T05:00:00Z')

describe('upcomingTrips', () => {
  it('lists trips still to come, soonest first, without demo trips', () => {
    const list = [trip('2026-12-20T08:00:00Z'), trip('2026-12-10T08:00:00Z'), trip('2026-12-15T06:13:00Z'), trip('2026-12-12T08:00:00Z', 'demo')]
    expect(upcomingTrips(list, now).map((t) => t.departure)).toEqual(['2026-12-15T06:13:00Z', '2026-12-20T08:00:00Z'])
    expect(upcomingTrips(list, now, 1)).toHaveLength(1)
  })

  it('tells a trip that has left from one still ahead', () => {
    expect(hasLeft(trip('2026-12-11T05:00:00Z'), now)).toBe(true)
    expect(hasLeft(trip('2026-12-11T05:01:00Z'), now)).toBe(false)
  })
})
