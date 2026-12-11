import { describe, expect, it } from 'vitest'
import type { MotisItinerary, MotisStopTime } from '../api/transitous'
import board from '../providers/__fixtures__/checkin/stoptimes-villach.json'
import course from '../providers/__fixtures__/checkin/trip-nj40236.json'
import { boardingIndex, checkInTrip, courseStops, departureBoard } from './checkIn'

// Recorded from Transitous on 11 Dec 2026 around 00:26 (Vienna): Villach Hbf, and the night train NJ 40236.
const stopTimes = (board as { stopTimes: MotisStopTime[] }).stopTimes
const trip = course as MotisItinerary
const now = new Date('2026-12-10T23:35:00Z')

describe('check-in', () => {
  it('shows one row per real departure, in time order', () => {
    const rows = departureBoard(stopTimes, now)
    // RJ 215 is in the ÖBB and the DELFI feed: one row, with the full line name.
    expect(rows.filter((r) => r.line?.startsWith('RJ'))).toHaveLength(1)
    expect(rows.find((r) => r.line?.startsWith('RJ'))?.line).toBe('RJ 215')
    // The night trains to Rome are listed by three feeds, in capitals by one of them.
    const rome = rows.filter((r) => /roma/i.test(r.headsign ?? ''))
    expect(rome.length).toBeLessThanOrEqual(2)
    expect(rome.every((r) => r.headsign !== 'ROMA TIBURTINA')).toBe(true)
    // NJ 236 (Stuttgart) and NJ 40236 (Wien) leave together but go different ways: both stay.
    expect(rows.map((r) => r.line)).toEqual(expect.arrayContaining(['NJ 236', 'NJ 40236']))
    expect(rows.map((r) => r.time)).toEqual([...rows.map((r) => r.time)].sort())
    // Ten feed rows, five real departures (NJ 295 and NJ 40233 are two coupled trains).
    expect(rows.map((r) => r.line)).toEqual(['RJ 215', 'NJ 236', 'NJ 40236', 'NJ 295', 'NJ 40233'])
  })

  it('keeps two bus lines apart that leave together for the same place', () => {
    const bus = (line: string, tripId: string): MotisStopTime => ({
      place: { name: 'Villach Hbf', lat: 46.6, lon: 13.8, departure: '2026-12-10T23:40:00Z' },
      mode: 'BUS',
      realTime: false,
      headsign: 'Villach Warmbad',
      tripId,
      displayName: line,
    })
    expect(departureBoard([bus('1', 'a'), bus('5', 'b')], now).map((r) => r.line)).toEqual(['1', '5'])
  })

  it('drops what left long ago or leaves much later', () => {
    expect(departureBoard(stopTimes, new Date('2026-12-11T03:00:00Z'))).toEqual([])
  })

  it('cuts the ridden section: Villach → Linz, with its stops and track', () => {
    const departure = departureBoard(stopTimes, now).find((r) => r.line === 'NJ 40236')!
    const stops = courseStops(trip.legs[0])
    const b = boardingIndex(stops, departure)
    expect(stops[b].name).toBe('Villach Hauptbahnhof')
    const linz = stops.findIndex((s) => s.name.startsWith('Linz'))
    const { trip: ride, stations } = checkInTrip(trip, b, linz, [])
    const leg = ride.legs[0]
    expect(leg.line).toBe('NJ 40236')
    expect(leg.stops?.map((s) => s.name)).toEqual(['Villach Hauptbahnhof', 'Salzburg Hauptbahnhof', 'Attnang-Puchheim Bahnhof', 'Wels Hauptbahnhof', 'Linz/Donau Hauptbahnhof'])
    expect(ride.departure).toBe('2026-12-10T23:45:00Z')
    expect(stations.map((s) => s.name)).toEqual(['Villach Hauptbahnhof', 'Linz/Donau Hauptbahnhof'])
    // The track starts near Villach and ends near Linz, much shorter than the whole run.
    const first = leg.geometry![0]
    const last = leg.geometry!.at(-1)!
    expect(Math.abs(first[0] - 13.85)).toBeLessThan(0.05)
    expect(Math.abs(last[0] - 14.29)).toBeLessThan(0.05)
    expect(leg.distanceKm).toBeGreaterThan(250)
    expect(leg.distanceKm).toBeLessThan(450)
  })

  it('refuses a section that goes backwards', () => {
    expect(() => checkInTrip(trip, 3, 2, [])).toThrow(RangeError)
  })
})
