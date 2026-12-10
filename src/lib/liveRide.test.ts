import { describe, expect, it } from 'vitest'
import type { MotisItinerary } from '../api/transitous'
import course from '../providers/__fixtures__/checkin/trip-nj40236.json'
import { courseStops } from './checkIn'
import { alightNow, isActiveRide, rideState, type ActiveRide } from './liveRide'

// NJ 40236: Villach 23:45 UTC → Salzburg 02:55 arr / 03:33 dep → … → Linz 04:58 arr → … → Wien Hbf.
const trip = course as MotisItinerary
const stops = courseStops(trip.legs[0])
const villach = stops.findIndex((s) => s.name === 'Villach Hauptbahnhof')
const linz = stops.findIndex((s) => s.name.startsWith('Linz'))
const ride: ActiveRide = { course: trip, board: villach, stop: { id: 'x', name: 'Villach Hbf', lat: 0, lon: 0, kind: 'major', sources: [], relevance: 1 }, checkedInAt: '' }
const at = (iso: string) => new Date(iso)

describe('live ride', () => {
  it('counts down to departure', () => {
    expect(rideState(ride, at('2026-12-10T23:40:00Z'))).toMatchObject({ phase: 'before', minutes: 5, next: villach, progress: 0 })
  })

  it('knows the next stop and the progress to the chosen exit', () => {
    const toLinz = { ...ride, alight: linz }
    const s = rideState(toLinz, at('2026-12-11T01:00:00Z'))
    expect(s.phase).toBe('riding')
    expect(stops[s.next].name).toBe('Salzburg Hauptbahnhof')
    expect(s.target).toBe(linz)
    expect(s.progress).toBeGreaterThan(0.1)
    expect(s.progress).toBeLessThan(0.5)
    expect(rideState(toLinz, at('2026-12-11T06:00:00Z')).phase).toBe('arrived')
  })

  it('gets off where the train is (or was last)', () => {
    // Standing in Salzburg (arrived 02:55, leaves 03:33): Salzburg.
    expect(stops[alightNow(ride, at('2026-12-11T03:10:00Z'))].name).toBe('Salzburg Hauptbahnhof')
    // Between Salzburg and Attnang: the last stop passed.
    expect(stops[alightNow(ride, at('2026-12-11T03:50:00Z'))].name).toBe('Salzburg Hauptbahnhof')
    // Before departure there is nothing behind you: the next stop.
    expect(alightNow(ride, at('2026-12-10T23:40:00Z'))).toBe(villach + 1)
  })
})

describe('stored ride', () => {
  it('accepts a real ride and rejects broken ones', () => {
    expect(isActiveRide(ride)).toBe(true)
    expect(isActiveRide({ ...ride, alight: linz })).toBe(true)
    expect(isActiveRide(null)).toBe(false)
    expect(isActiveRide({ board: 3 })).toBe(false)
    expect(isActiveRide({ ...ride, board: 99 })).toBe(false)
    expect(isActiveRide({ ...ride, alight: villach })).toBe(false)
  })
})
