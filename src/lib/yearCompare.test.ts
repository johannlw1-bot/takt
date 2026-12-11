import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { yearCompare } from './yearCompare'

const stations = new Map([
  ['a', { id: 'a', name: 'A', lat: 46.6, lon: 13.8, tz: 'Europe/Vienna' }],
  ['b', { id: 'b', name: 'B', lat: 46.6, lon: 14.3, tz: 'Europe/Vienna' }],
]) as unknown as Map<string, Station>
const trip = (departure: string, km: number) =>
  ({ source: 'manual', originId: 'a', destinationId: 'b', departure, distanceKm: km, mode: 'train', legs: [{ mode: 'train', fromId: 'a', toId: 'b', departure }] }) as unknown as Trip

describe('yearCompare', () => {
  const trips = [trip('2025-03-01T08:00:00Z', 100), trip('2025-12-20T08:00:00Z', 50), trip('2026-02-01T08:00:00Z', 80)]

  it('compares the running year with the year before up to the same day', () => {
    expect(yearCompare(trips, stations, 2026, new Date('2026-12-11T09:00:00Z'))).toEqual({ year: 2025, km: 100, trips: 1, toDate: true })
  })

  it('compares a finished year with the whole year before', () => {
    expect(yearCompare(trips, stations, 2026, new Date('2027-01-05T09:00:00Z'))).toEqual({ year: 2025, km: 150, trips: 2, toDate: false })
  })

  it('is null without trips the year before', () => {
    expect(yearCompare(trips, stations, 2025)).toBeNull()
  })
})
