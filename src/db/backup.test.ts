import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { exportData, ImportError, importData, importDataReport } from './backup'
import { db, saveTrip } from './db'

const stations: Station[] = [
  { id: 'a', name: 'Villach Hbf', lat: 46.62, lon: 13.85, tz: 'Europe/Vienna', country: 'AT' },
  { id: 'b', name: 'Wien Hbf', lat: 48.18, lon: 16.38, tz: 'Europe/Vienna', country: 'AT' },
]
const trip: Trip = {
  mode: 'train',
  line: 'RJ 632',
  originId: 'a',
  destinationId: 'b',
  departure: '2026-12-01T07:25:00Z',
  arrival: '2026-12-01T11:42:00Z',
  distanceKm: 362,
  legs: [{ mode: 'train', line: 'RJ 632', fromId: 'a', toId: 'b', departure: '2026-12-01T07:25:00Z', arrival: '2026-12-01T11:42:00Z' }],
  source: 'manual',
  createdAt: '2026-12-01T12:00:00Z',
}

afterEach(async () => {
  db.close()
  await Dexie.delete('takt')
  await db.open()
})

describe('export and import', () => {
  it('names the file after Transitly but keeps the format id "takt"', async () => {
    await saveTrip(trip, stations)
    const { filename, blob } = await exportData()
    expect(filename).toMatch(/^transitly-trips-\d{4}-\d{2}-\d{2}\.json$/)
    const data = JSON.parse(await blob.text())
    expect(data.app).toBe('takt')
    expect(data.trips).toHaveLength(1)
  })

  it('round-trips into an empty database and skips duplicates', async () => {
    await saveTrip(trip, stations)
    const text = await (await exportData()).blob.text()
    await db.trips.clear()
    expect(await importData(text)).toBe(1)
    expect(await importData(text)).toBe(0)
    const [back] = await db.trips.toArray()
    expect(back.line).toBe('RJ 632')
    expect(back.legs[0].stops?.map((s) => s.name)).toEqual(['Villach Hbf', 'Wien Hbf'])
  })

  it('keeps the note and the edit time through export and import', async () => {
    await saveTrip({ ...trip, note: 'Nebel über dem Wörthersee', editedAt: '2026-12-02T08:00:00Z' }, stations)
    const text = await (await exportData()).blob.text()
    await db.trips.clear()
    expect(await importData(text)).toBe(1)
    expect((await db.trips.toArray())[0]).toMatchObject({ note: 'Nebel über dem Wörthersee', editedAt: '2026-12-02T08:00:00Z' })
  })

  it('reports duplicates (also within the file) and unreadable entries', async () => {
    await saveTrip(trip, stations)
    const other = { ...trip, departure: '2026-12-02T07:25:00Z' }
    const file = { app: 'takt', version: 1, exportedAt: '', stations, trips: [trip, other, other, { broken: true }, null] }
    expect(await importDataReport(JSON.stringify(file))).toEqual({ added: 1, duplicates: 2, unreadable: 2 })
    expect(await db.trips.count()).toBe(2)
  })

  it('reads an export from the first versions (old modes, no stops, no note)', async () => {
    const old = {
      app: 'takt',
      version: 1,
      exportedAt: '2026-11-20T10:00:00Z',
      stations,
      trips: [
        {
          id: 7,
          mode: 'long-distance',
          originId: 'a',
          destinationId: 'b',
          departure: '2026-11-19T07:25:00Z',
          legs: [{ mode: 'regional', fromId: 'a', toId: 'b', departure: '2026-11-19T07:25:00Z' }],
          source: 'manual',
          createdAt: '2026-11-19T12:00:00Z',
        },
      ],
    }
    expect(await importDataReport(JSON.stringify(old))).toEqual({ added: 1, duplicates: 0, unreadable: 0 })
    const [back] = await db.trips.toArray()
    expect(back.mode).toBe('train')
    expect(back.legs[0].mode).toBe('train')
    expect(back.legs[0].stops?.map((s) => s.name)).toEqual(['Villach Hbf', 'Wien Hbf'])
    expect(back.note).toBeUndefined()
  })

  it('rejects files that are not an export', async () => {
    await expect(importData('{"app":"other","trips":[],"stations":[]}')).rejects.toBeInstanceOf(ImportError)
    await expect(importData('not json')).rejects.toBeInstanceOf(ImportError)
  })
})
