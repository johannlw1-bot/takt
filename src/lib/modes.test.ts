import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { fromMotisMode, migrateTrip, normalizeMode } from './modes'

describe('mode mapping', () => {
  it('maps Transitous modes to the six categories', () => {
    expect(fromMotisMode('HIGHSPEED_RAIL')).toBe('train')
    expect(fromMotisMode('REGIONAL_RAIL')).toBe('train')
    expect(fromMotisMode('SUBURBAN')).toBe('train')
    expect(fromMotisMode('NIGHT_RAIL')).toBe('train')
    expect(fromMotisMode('SUBWAY')).toBe('metro')
    expect(fromMotisMode('TRAM')).toBe('tram')
    expect(fromMotisMode('COACH')).toBe('bus')
    expect(fromMotisMode('FERRY')).toBe('ferry')
    expect(fromMotisMode('FUNICULAR')).toBe('cable-car')
    expect(fromMotisMode('GONDOLA')).toBe('cable-car')
    expect(fromMotisMode('WALK')).toBeNull()
    expect(fromMotisMode('AIRPLANE')).toBeNull()
  })

  it('normalizes legacy and unknown modes', () => {
    expect(normalizeMode('long-distance')).toBe('train')
    expect(normalizeMode('regional')).toBe('train')
    expect(normalizeMode('metro')).toBe('metro')
    expect(normalizeMode('cable-car')).toBe('cable-car')
    expect(normalizeMode('TRAM')).toBe('tram')
    expect(normalizeMode('hovercraft')).toBe('train')
    expect(normalizeMode(undefined)).toBe('train')
  })
})

const legacyTrip = {
  mode: 'long-distance',
  line: 'RJ 659 › 13A',
  originId: 'a',
  destinationId: 'c',
  departure: '2025-05-01T08:00:00Z',
  arrival: '2025-05-01T10:00:00Z',
  distanceKm: 312,
  transfers: 1,
  legs: [
    { mode: 'regional', line: 'RJ 659', fromId: 'a', toId: 'b', departure: '2025-05-01T08:00:00Z', distanceKm: 300, geometry: [[1, 2], [3, 4]] },
    { mode: 'bus', line: '13A', fromId: 'b', toId: 'c', departure: '2025-05-01T09:30:00Z', distanceKm: 12 },
  ],
  source: 'transitous',
  createdAt: '2025-05-01T10:00:00Z',
} as unknown as Trip

describe('migrateTrip', () => {
  it('maps trip and leg modes and keeps everything else', () => {
    const migrated = migrateTrip(legacyTrip)
    expect(migrated.mode).toBe('train')
    expect(migrated.legs.map((l) => l.mode)).toEqual(['train', 'bus'])
    expect({ ...migrated, mode: legacyTrip.mode, legs: legacyTrip.legs }).toEqual(legacyTrip)
    expect(migrated.legs[0]).toEqual({ ...legacyTrip.legs[0], mode: 'train' })
  })
})

describe('database upgrade v3 → current', () => {
  it('migrates stored trips without losing data', async () => {
    // A database as an older takt version left it.
    const old = new Dexie('takt')
    old.version(1).stores({ trips: '++id, mode, departure, originId, destinationId', stations: 'id, name' })
    old.version(2).stores({ trips: '++id, mode, departure, originId, destinationId, createdAt', stations: 'id, name, country' })
    old.version(3).stores({ settings: 'key' })
    await old.open()
    await old.table('trips').bulkAdd([legacyTrip, { ...legacyTrip, mode: 'metro', legs: [{ ...legacyTrip.legs[1], mode: 'metro' }] }])
    await old.table('stations').add({ id: 'a', name: 'A', lat: 1, lon: 2 })
    await old.table('settings').add({ key: 'units', value: 'mi' })
    old.close()

    const { db } = await import('../db/db')
    const trips = await db.trips.orderBy('id').toArray()
    expect(db.verno).toBeGreaterThanOrEqual(4)
    expect(trips).toHaveLength(2)
    // Stops (v5) and geometry sources (v6) are tested elsewhere; here only the mode migration counts.
    const withoutStops = { ...trips[0], legs: trips[0].legs.map(({ stops: _stops, geometrySource: _source, ...leg }) => leg) }
    expect(withoutStops).toEqual({ ...legacyTrip, id: 1, mode: 'train', legs: [{ ...legacyTrip.legs[0], mode: 'train' }, legacyTrip.legs[1]] })
    expect(trips[1].mode).toBe('metro')
    expect(await db.stations.count()).toBe(1)
    expect(await db.settings.get('units')).toEqual({ key: 'units', value: 'mi' })
    expect(await db.trips.where('mode').equals('train').count()).toBe(1)
  })
})
