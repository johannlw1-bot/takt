import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { onThisDay } from './onThisDay'

const stations = new Map<string, Station>([['wien', { id: 'wien', name: 'Wien', lat: 48.2, lon: 16.37, tz: 'Europe/Vienna' }]])
const trip = (departure: string, source: Trip['source'] = 'manual'): Trip => ({
  mode: 'train',
  originId: 'wien',
  destinationId: 'wien',
  departure,
  legs: [],
  source,
  createdAt: departure,
})

describe('on this day', () => {
  const today = new Date('2026-12-11T09:00:00+01:00')

  it('finds the most recent earlier year with trips on this day', () => {
    const result = onThisDay(
      [
        trip('2024-12-11T08:00:00+01:00'),
        trip('2025-12-11T18:00:00+01:00'),
        trip('2025-12-11T07:00:00+01:00'),
        trip('2025-12-12T07:00:00+01:00'), // another day
        trip('2026-12-11T07:00:00+01:00'), // today itself
        trip('2025-12-11T09:00:00+01:00', 'demo'),
      ],
      stations,
      today,
    )
    expect(result?.yearsAgo).toBe(1)
    expect(result?.trips.map((t) => t.departure)).toEqual(['2025-12-11T07:00:00+01:00', '2025-12-11T18:00:00+01:00'])
  })

  it('uses the local day: 23:30 UTC on the 10th is the 11th in Vienna', () => {
    expect(onThisDay([trip('2023-12-10T23:30:00Z')], stations, today)?.yearsAgo).toBe(3)
  })

  it('is null without such trips', () => {
    expect(onThisDay([trip('2025-11-11T08:00:00+01:00')], stations, today)).toBeNull()
  })
})
