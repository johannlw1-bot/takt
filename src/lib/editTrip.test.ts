import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { applyTripEdit } from './editTrip'
import { zonedParts } from './timezone'

const tz = 'Europe/Vienna'
const trip: Trip = {
  id: 1,
  mode: 'train',
  line: 'RJX 638',
  originId: 'a',
  destinationId: 'b',
  departure: '2026-12-15T06:33:00Z',
  arrival: '2026-12-15T10:07:00Z',
  legs: [
    {
      mode: 'train',
      line: 'RJX 638',
      fromId: 'a',
      toId: 'b',
      departure: '2026-12-15T06:33:00Z',
      arrival: '2026-12-15T10:07:00Z',
      stops: [
        { id: 'a', name: 'A', lat: 0, lon: 0, departure: '2026-12-15T06:33:00Z' },
        { id: 'm', name: 'M', lat: 0, lon: 0, arrival: '2026-12-15T08:00:00Z', departure: '2026-12-15T08:02:00Z' },
        { id: 'b', name: 'B', lat: 0, lon: 0, arrival: '2026-12-15T10:07:00Z' },
      ],
    },
  ],
  source: 'transitous',
  createdAt: '2026-12-15T06:00:00Z',
}

describe('editing a trip', () => {
  it('shows times as wall-clock in the origin zone', () => {
    expect(zonedParts(trip.departure, tz)).toEqual({ date: '2026-12-15', time: '07:33' })
  })

  it('moves all times with a new departure and keeps the stops consistent', () => {
    const edited = applyTripEdit(trip, { note: '  Nebel  ', mode: 'train', line: 'RJX 638', date: '2026-12-15', departureTime: '08:33', arrivalTime: '12:07' }, tz)
    expect(edited.note).toBe('Nebel')
    expect(edited.departure).toBe('2026-12-15T07:33:00.000Z')
    expect(edited.arrival).toBe('2026-12-15T11:07:00.000Z')
    expect(edited.legs[0].stops?.[1]).toMatchObject({ arrival: '2026-12-15T09:00:00.000Z', departure: '2026-12-15T09:02:00.000Z' })
    expect(edited.legs[0].stops?.[2].arrival).toBe('2026-12-15T11:07:00.000Z')
    expect(edited.editedAt).toBeDefined()
  })

  it('an arrival before the departure is the next day; mode and line change', () => {
    const edited = applyTripEdit(trip, { note: '', mode: 'bus', line: ' 5110 ', date: '2026-12-15', departureTime: '23:00', arrivalTime: '01:30' }, tz)
    expect(edited.arrival).toBe('2026-12-16T00:30:00.000Z')
    expect(edited.legs[0]).toMatchObject({ mode: 'bus', line: '5110' })
    expect(edited.note).toBeUndefined()
  })

  it('an untouched arrival moves along with the departure', () => {
    // 07:33 → 11:07; only the departure changes to 11:20: the trip still takes 3 h 34 min.
    const edited = applyTripEdit(trip, { note: '', date: '2026-12-15', departureTime: '11:20', arrivalTime: '11:07' }, tz)
    expect(edited.arrival).toBe('2026-12-15T13:54:00.000Z')
  })

  it('multi-leg trips only take the note', () => {
    const two = { ...trip, legs: [trip.legs[0], trip.legs[0]] }
    const edited = applyTripEdit(two, { note: 'x', date: '2027-01-01', departureTime: '05:00' }, tz)
    expect(edited.departure).toBe(trip.departure)
    expect(edited.note).toBe('x')
  })
})
