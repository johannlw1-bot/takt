import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { db } from './db'

/** The database as takt v4 left it: legs without stops. */
async function seedV4() {
  const old = new Dexie('takt')
  old.version(4).stores({
    trips: '++id, mode, departure, originId, destinationId, createdAt',
    stations: 'id, name, country',
    settings: 'key',
  })
  await old.table('stations').bulkAdd([
    { id: 'a', name: 'Döbriach Ort', lat: 46.77, lon: 13.65, tz: 'Europe/Vienna' },
    { id: 'b', name: 'Spittal-Millstättersee Bahnhof', lat: 46.8, lon: 13.5, tz: 'Europe/Vienna' },
  ])
  await old.table('trips').add({
    mode: 'bus',
    line: '5110',
    originId: 'a',
    destinationId: 'b',
    departure: '2026-12-08T06:12:00Z',
    arrival: '2026-12-08T06:41:00Z',
    distanceKm: 17,
    legs: [{ mode: 'bus', line: '5110', fromId: 'a', toId: 'b', departure: '2026-12-08T06:12:00Z', arrival: '2026-12-08T06:41:00Z', geometry: [[13.65, 46.77], [13.5, 46.8]] }],
    source: 'transitous',
    createdAt: '2026-12-08T07:00:00Z',
  })
  old.close()
}

afterEach(async () => {
  db.close()
  await Dexie.delete('takt')
})

describe('Dexie migration v5 (stops)', () => {
  it('adds both ends as stops to every leg and keeps everything else', async () => {
    await seedV4()
    const [trip] = await db.trips.toArray()
    expect(db.verno).toBeGreaterThanOrEqual(5)
    expect(trip.line).toBe('5110')
    expect(trip.legs[0].geometry).toHaveLength(2)
    expect(trip.legs[0].stops).toEqual([
      { id: 'a', name: 'Döbriach Ort', lat: 46.77, lon: 13.65, tz: 'Europe/Vienna', departure: '2026-12-08T06:12:00Z' },
      { id: 'b', name: 'Spittal-Millstättersee Bahnhof', lat: 46.8, lon: 13.5, tz: 'Europe/Vienna', arrival: '2026-12-08T06:41:00Z' },
    ])
    expect(trip.legs[0].detailed).toBeUndefined()
    // v6: the stored track came from the timetable.
    expect(trip.legs[0].geometrySource).toBe('timetable')
  })
})
