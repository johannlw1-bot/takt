import { describe, expect, it } from 'vitest'
import type { MotisItinerary, MotisLeg } from '../api/transitous'
import type { StopCandidate } from '../providers/types'
import type { Station, Trip } from '../types/transit'
import { itineraryToTrip } from './itinerary'
import { buildManualTrip } from './manualTrip'
import { isSameStop, matchItinerary, mergeDetails } from './matchItinerary'
import { withStops } from './stops'

const place = (name: string, stopId: string, lat: number, lon: number, times: { arrival?: string; departure?: string } = {}) => ({
  name,
  stopId,
  lat,
  lon,
  tz: 'Europe/Vienna',
  ...times,
})

const busLeg: MotisLeg = {
  mode: 'BUS',
  displayName: '5110',
  agencyName: 'Postbus',
  tripId: 'trip-5110-0612',
  from: place('Döbriach Seezentrum', 'doeb', 46.7697, 13.6478),
  to: place('Spittal-Millstätter See Bahnhof', 'spit', 46.7975, 13.495),
  startTime: '2026-12-08T06:12:00Z',
  endTime: '2026-12-08T06:41:00Z',
  intermediateStops: [
    place('Dellach Ost', 'dell', 46.7836, 13.6214, { arrival: '2026-12-08T06:17:00Z', departure: '2026-12-08T06:17:00Z' }),
    place('Millstatt Stift', 'mill', 46.8045, 13.5797, { arrival: '2026-12-08T06:24:00Z', departure: '2026-12-08T06:25:00Z' }),
  ],
  legGeometry: { points: '_ibE_ibE_seK_seK', precision: 5 },
}

const itinerary = (leg: MotisLeg): MotisItinerary => ({ startTime: leg.startTime, endTime: leg.endTime, duration: 1740, transfers: 0, legs: [leg] })

describe('itineraryToTrip stores the stops', () => {
  it('keeps every stop in travel order with both ends and their times', () => {
    const { trip } = itineraryToTrip(itinerary(busLeg), [])
    const stops = trip.legs[0].stops!
    expect(stops.map((s) => s.name)).toEqual(['Döbriach Seezentrum', 'Dellach Ost', 'Millstatt Stift', 'Spittal-Millstätter See Bahnhof'])
    expect(stops[0]).toMatchObject({ id: 'doeb', departure: '2026-12-08T06:12:00Z', arrival: undefined })
    expect(stops[2]).toMatchObject({ id: 'mill', arrival: '2026-12-08T06:24:00Z', departure: '2026-12-08T06:25:00Z', tz: 'Europe/Vienna' })
    expect(stops[3]).toMatchObject({ id: 'spit', arrival: '2026-12-08T06:41:00Z', departure: undefined })
    expect(trip.legs[0]).toMatchObject({ detailed: true, tripId: 'trip-5110-0612' })
  })
})

describe('withStops', () => {
  it('gives legs without stops their two ends and leaves stored stops alone', () => {
    const stations = new Map<string, Station>([
      ['a', { id: 'a', name: 'A', lat: 1, lon: 2 }],
      ['b', { id: 'b', name: 'B', lat: 3, lon: 4 }],
    ])
    const legs = [
      { mode: 'bus' as const, fromId: 'a', toId: 'b', departure: 'd', arrival: 'r' },
      { mode: 'bus' as const, fromId: 'b', toId: 'a', departure: 'd', stops: [{ id: 'x', name: 'X', lat: 0, lon: 0 }] },
    ]
    const result = withStops({ legs }, stations)
    expect(result.legs[0].stops).toEqual([
      { id: 'a', name: 'A', lat: 1, lon: 2, tz: undefined, departure: 'd' },
      { id: 'b', name: 'B', lat: 3, lon: 4, tz: undefined, arrival: 'r' },
    ])
    expect(result.legs[1].stops).toEqual([{ id: 'x', name: 'X', lat: 0, lon: 0 }])
  })
})

describe('matching a manual trip to a connection', () => {
  const geo = (id: string, name: string, lat: number, lon: number): StopCandidate => ({ id, transitousId: id, name, lat, lon, tz: 'Europe/Vienna', kind: 'stop', sources: ['transitous'], relevance: 1 })
  const manual = buildManualTrip({
    from: geo('doeb-geo', 'Döbriach Ort', 46.7698, 13.6479),
    to: geo('spit', 'Spittal-Millstättersee Bahnhof', 46.7975, 13.495),
    mode: 'bus',
    date: '2026-12-08',
    departureTime: '07:00',
  })
  const stations = new Map(manual.stations.map((s) => [s.id, s]))
  const trip: Trip = manual.trip

  it('treats nearby stops as the same and matches within an hour', () => {
    expect(isSameStop(stations.get('doeb-geo')!, busLeg.from)).toBe(true)
    expect(matchItinerary(trip, [itinerary(busLeg)], stations, 60)).not.toBeNull()
  })

  it('rejects other modes and departures outside the tolerance', () => {
    expect(matchItinerary(trip, [itinerary({ ...busLeg, mode: 'TRAM' })], stations, 60)).toBeNull()
    const late = { ...busLeg, startTime: '2026-12-08T08:30:00Z' }
    expect(matchItinerary(trip, [itinerary(late)], stations, 60)).toBeNull()
  })

  it('takes stops, route and timetable times, keeps its own stations', () => {
    const merged = mergeDetails(trip, itinerary(busLeg), stations)
    const leg = merged.legs[0]
    expect(leg.stops!.map((s) => s.id)).toEqual(['doeb-geo', 'dell', 'mill', 'spit'])
    expect(leg.stops![0].name).toBe('Döbriach Ort')
    expect(leg).toMatchObject({ detailed: true, line: '5110', operator: 'Postbus', departure: '2026-12-08T06:12:00Z' })
    expect(leg.geometry!.length).toBeGreaterThan(1)
    expect(merged.departure).toBe('2026-12-08T06:12:00Z')
    expect(merged.arrival).toBe('2026-12-08T06:41:00Z')
  })
})
