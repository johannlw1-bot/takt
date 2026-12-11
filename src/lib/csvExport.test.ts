import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { tripsToCsv } from './csvExport'
import { readCsvTrips } from './csvTrips'

const tz = 'Europe/Vienna'
const stations = new Map([
  ['vil', { id: 'vil', name: 'Villach Hbf', tz }],
  ['wien', { id: 'wien', name: 'Wien Hbf', tz }],
]) as unknown as Map<string, Station>
const trips = [
  {
    source: 'manual',
    mode: 'train',
    originId: 'vil',
    destinationId: 'wien',
    departure: '2026-03-02T06:33:00Z',
    arrival: '2026-03-02T10:07:00Z',
    note: 'Fensterplatz, "Ruhe"',
    distanceKm: 374.6,
    legs: [{ line: 'RJX 638', fromId: 'vil', toId: 'wien' }],
  },
  { source: 'demo', mode: 'bus', originId: 'vil', destinationId: 'wien', departure: '2026-01-01T06:00:00Z', legs: [] },
] as unknown as Trip[]

describe('tripsToCsv', () => {
  it('writes local dates and times, quotes where needed, skips demo trips', () => {
    const csv = tripsToCsv(trips, stations)
    expect(csv.startsWith('﻿date,from,to,departure,arrival,mode,line,note,distance_km,minutes\r\n')).toBe(true)
    expect(csv).toContain('2026-03-02,Villach Hbf,Wien Hbf,07:33,11:07,train,RJX 638,"Fensterplatz, ""Ruhe""",375,214')
    expect(csv.trim().split('\r\n')).toHaveLength(2)
  })

  it('reads back through the CSV import', () => {
    const read = readCsvTrips(tripsToCsv(trips, stations))
    expect(read.trips[0]).toMatchObject({ from: 'Villach Hbf', to: 'Wien Hbf', date: '2026-03-02', departureTime: '07:33', arrivalTime: '11:07', mode: 'train', lineName: 'RJX 638', note: 'Fensterplatz, "Ruhe"' })
  })
})
