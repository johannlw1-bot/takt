import { describe, expect, it } from 'vitest'
import type { MotisItinerary } from '../api/transitous'
import course from '../providers/__fixtures__/checkin/trip-nj40236.json'
import { courseStops } from './checkIn'
import { haversineKm } from './geo'
import type { ActiveRide } from './liveRide'
import { livePosition, rideTrack } from './livePosition'

// NJ 40236: Villach dep 23:45 UTC → Salzburg arr 01:55, dep 03:33.
const trip = course as MotisItinerary
const stops = courseStops(trip.legs[0])
const villach = stops.findIndex((s) => s.name === 'Villach Hauptbahnhof')
const salzburg = stops.findIndex((s) => s.name === 'Salzburg Hauptbahnhof')
const ride: ActiveRide = { course: trip, board: villach, stop: { id: 'x', name: 'Villach Hbf', lat: 0, lon: 0, kind: 'major', sources: [], relevance: 1 }, checkedInAt: '' }
const km = (p: [number, number], i: number) => haversineKm(p, [stops[i].lon, stops[i].lat])

describe('live position', () => {
  it('waits at the boarding stop before departure', () => {
    expect(km(livePosition(ride, new Date('2026-12-10T23:40:00Z')), villach)).toBeLessThan(0.01)
  })

  it('moves along the track between two stops', () => {
    const mid = livePosition(ride, new Date('2026-12-11T00:50:00Z'))
    expect(km(mid, villach)).toBeGreaterThan(30)
    expect(km(mid, salzburg)).toBeGreaterThan(30)
  })

  it('the ride track runs from the boarding stop to the chosen exit', () => {
    const track = rideTrack({ ...ride, alight: salzburg })
    expect(track.length).toBeGreaterThan(10)
    expect(km(track[0], villach)).toBeLessThan(1)
    expect(km(track[track.length - 1], salzburg)).toBeLessThan(1)
  })

  it('stands at a stop while the train waits there', () => {
    expect(km(livePosition(ride, new Date('2026-12-11T02:30:00Z')), salzburg)).toBeLessThan(1)
  })
})
