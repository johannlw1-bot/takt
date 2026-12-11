import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { monthCells, rideDays } from './rideDays'

const stations = new Map<string, Station>([['v', { id: 'v', name: 'Villach', lat: 0, lon: 0, tz: 'Europe/Vienna' }]])
const trip = (departure: string) => ({ originId: 'v', departure }) as Trip

describe('ride days', () => {
  it('counts trips per local day of the year', () => {
    const days = rideDays([trip('2026-03-02T06:00:00Z'), trip('2026-03-02T16:00:00Z'), trip('2026-03-02T23:30:00Z'), trip('2025-12-31T23:30:00Z')], stations, 2026)
    // 23:30 UTC is already 3 March in Vienna; 31 Dec 23:30 UTC is 1 Jan 2026 there.
    expect(Object.fromEntries(days)).toEqual({ '2026-03-02': 2, '2026-03-03': 1, '2026-01-01': 1 })
  })

  it('lays out a month Monday first', () => {
    // 1 March 2026 is a Sunday: six blanks.
    const cells = monthCells(2026, 2)
    expect(cells.slice(0, 7)).toEqual([null, null, null, null, null, null, '2026-03-01'])
    expect(cells).toHaveLength(6 + 31)
  })
})
