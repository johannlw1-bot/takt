import { describe, expect, it } from 'vitest'
import type { Leg, Station, Trip } from '../types/transit'
import {
  computeStats,
  EARTH_CIRCUMFERENCE_KM,
  filterByPeriod,
  legKm,
  localWeekday,
  realTrips,
  tripYear,
  tripYears,
} from './stats'

const station = (id: string, country: string, tz: string, lat = 0, lon = 0): Station => ({
  id,
  name: id,
  country,
  tz,
  lat,
  lon,
})

const stations = new Map(
  [
    station('wien', 'AT', 'Europe/Vienna', 48.185, 16.378),
    station('graz', 'AT', 'Europe/Vienna', 47.072, 15.417),
    station('muc', 'DE', 'Europe/Berlin', 48.14, 11.558),
    station('nyc', 'US', 'America/New_York', 40.75, -73.99),
    station('was', 'US', 'America/New_York', 38.9, -77.0),
  ].map((s) => [s.id, s]),
)

let nextId = 1
function trip(legs: Partial<Leg>[], extra: Partial<Trip> = {}): Trip {
  const full = legs.map((l) => ({ mode: 'train', fromId: 'wien', toId: 'graz', departure: '2025-03-03T08:00:00Z', ...l }) as Leg)
  return {
    id: nextId++,
    mode: full[0].mode,
    originId: full[0].fromId,
    destinationId: full[full.length - 1].toId,
    departure: full[0].departure,
    legs: full,
    source: 'manual',
    createdAt: '2025-01-01T00:00:00Z',
    ...extra,
  }
}

describe('distance sums', () => {
  it('adds up leg distances across trips and categories', () => {
    const trips = [
      trip([{ distanceKm: 200, line: 'RJ 1' }]),
      trip([
        { distanceKm: 100.5, line: 'RJ 2' },
        { mode: 'bus', fromId: 'graz', toId: 'muc', distanceKm: 50, line: '13A' },
      ]),
    ]
    const stats = computeStats(trips, stations)
    expect(stats.summary.km).toBeCloseTo(350.5)
    expect(stats.summary.trips).toBe(2)
    expect(stats.summary.earthLaps).toBeCloseTo(350.5 / EARTH_CIRCUMFERENCE_KM)
    expect(stats.categories).toEqual([
      { mode: 'train', trips: 2, km: 300.5 },
      { mode: 'bus', trips: 1, km: 50 },
    ])
  })

  it('falls back to the trip distance, then to the straight line', () => {
    const single = trip([{}], { distanceKm: 150 })
    expect(legKm(single.legs[0], single, stations)).toBe(150)
    const unmeasured = trip([{}, { fromId: 'graz', toId: 'wien' }])
    // Wien – Graz is about 145 km as the crow flies.
    expect(legKm(unmeasured.legs[0], unmeasured, stations)).toBeGreaterThan(140)
    expect(legKm(unmeasured.legs[0], unmeasured, stations)).toBeLessThan(150)
  })

  it('restricts every figure to one category', () => {
    const trips = [
      trip([
        { distanceKm: 100, line: 'RJ 2', arrival: '2025-03-03T09:00:00Z' },
        { mode: 'bus', fromId: 'graz', toId: 'muc', distanceKm: 50, line: '13A', departure: '2025-03-03T09:10:00Z', arrival: '2025-03-03T09:40:00Z' },
      ]),
      trip([{ distanceKm: 80 }]),
    ]
    const bus = computeStats(trips, stations, 'bus')
    expect(bus.summary).toMatchObject({ trips: 1, km: 50, minutes: 30, stations: 2, countries: 2, lines: 1 })
    expect(bus.topLines).toEqual([{ mode: 'bus', line: '13A', count: 1, km: 50 }])
    expect(bus.categories).toEqual([{ mode: 'bus', trips: 1, km: 50 }])
    expect(bus.longest?.km).toBe(50)
  })

  it('finds longest trip, top route, top station, top lines and weekdays', () => {
    const trips = [
      trip([{ distanceKm: 190, line: 'RJ 1', departure: '2025-03-03T08:00:00Z' }]), // Monday
      trip([{ fromId: 'graz', toId: 'wien', distanceKm: 190, line: 'RJ 1', departure: '2025-03-04T08:00:00Z' }]), // Tuesday
      trip([{ fromId: 'nyc', toId: 'was', distanceKm: 360, line: 'Acela', departure: '2025-03-09T02:00:00Z' }]), // Saturday evening in New York
    ]
    const stats = computeStats(trips, stations)
    expect(stats.longest?.trip.id).toBe(trips[2].id)
    expect(stats.topRoute).toMatchObject({ count: 2 })
    expect(stats.topStation?.visits).toBe(2)
    expect(stats.topLines[0]).toEqual({ mode: 'train', line: 'RJ 1', count: 2, km: 380 })
    expect(stats.weekdays).toEqual([1, 1, 0, 0, 0, 1, 0])
    expect(stats.summary.lines).toBe(2)
    expect(stats.summary.countries).toBe(2)
  })

  it('is all zero without trips', () => {
    const stats = computeStats([], stations)
    expect(stats.summary).toMatchObject({ trips: 0, km: 0, stations: 0 })
    expect(stats.categories).toEqual([])
    expect(stats.longest).toBeUndefined()
  })
})

describe('year filter', () => {
  const newYear = trip([{ fromId: 'nyc', toId: 'was', departure: '2026-01-01T03:00:00Z' }])
  const vienna = trip([{ departure: '2025-12-31T23:30:00Z' }])
  const early = trip([{ departure: '2024-06-01T10:00:00Z' }])

  it('uses the origin time zone', () => {
    // 03:00 UTC on Jan 1 is still New Year's Eve in New York …
    expect(tripYear(newYear, stations)).toBe(2025)
    // … while 23:30 UTC on Dec 31 is already the new year in Vienna.
    expect(tripYear(vienna, stations)).toBe(2026)
  })

  it('lists only years with trips, newest first', () => {
    expect(tripYears([early, newYear, vienna], stations)).toEqual([2026, 2025, 2024])
  })

  it('filters by year or keeps everything', () => {
    const all = [early, newYear, vienna]
    expect(filterByPeriod(all, stations, 'all')).toHaveLength(3)
    expect(filterByPeriod(all, stations, 2025)).toEqual([newYear])
    expect(filterByPeriod(all, stations, 2023)).toEqual([])
  })

  it('counts weekdays in local time', () => {
    expect(localWeekday('2025-03-09T02:00:00Z', 'America/New_York')).toBe(5)
    expect(localWeekday('2025-03-09T02:00:00Z')).toBe(6)
  })
})

describe('demo trips', () => {
  it('never count', () => {
    const trips = [trip([{ distanceKm: 10 }]), trip([{ distanceKm: 999 }], { source: 'demo' })]
    expect(computeStats(realTrips(trips), stations).summary.km).toBe(10)
  })
})
