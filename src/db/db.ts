import Dexie, { type EntityTable } from 'dexie'
import { migrateTrip } from '../lib/modes'
import { withStops } from '../lib/stops'
import { withGeometrySource } from '../providers/shapes/resolveShape'
import type { SettingRow } from '../settings/settings'
import type { Station, Trip } from '../types/transit'

/**
 * Local-first database. All user data lives here; nothing is sent to a server.
 * The name stays "takt" (the app's former name) forever: a new name would be an empty database.
 */
export const db = new Dexie('takt') as Dexie & {
  trips: EntityTable<Trip, 'id'>
  stations: EntityTable<Station, 'id'>
  settings: EntityTable<SettingRow, 'key'>
}

db.version(1).stores({
  trips: '++id, mode, departure, originId, destinationId',
  stations: 'id, name',
})

// v2: trips carry legs with geometry; stations carry country/city/tz.
db.version(2).stores({
  trips: '++id, mode, departure, originId, destinationId, createdAt',
  stations: 'id, name, country',
})

// v3: app settings (language, units, globe lighting), one row per key.
db.version(3).stores({
  settings: 'key',
})

// v4: six transport categories. Old modes (long-distance, regional, …) are mapped in place,
// on the trip and on every leg; nothing else is touched.
db.version(4)
  .stores({})
  .upgrade((tx) =>
    tx
      .table<Trip>('trips')
      .toCollection()
      .modify((trip) => {
        const migrated = migrateTrip(trip)
        trip.mode = migrated.mode
        trip.legs = migrated.legs
      }),
  )

// v5: every leg stores its stops (incl. both ends). Older trips get their two ends from the stations
// table; the stops in between can be reloaded from Transitous later. Nothing else changes.
db.version(5)
  .stores({})
  .upgrade(async (tx) => {
    const stations = new Map((await tx.table<Station>('stations').toArray()).map((s) => [s.id, s]))
    await tx
      .table<Trip>('trips')
      .toCollection()
      .modify((trip) => {
        trip.legs = withStops(trip, stations).legs
      })
  })

// v6: every leg records where its line comes from (timetable, road, stops, arc), so routes can be
// improved later. All stored tracks so far came from Transitous; the rest is stops or arc.
db.version(6)
  .stores({})
  .upgrade(async (tx) => {
    await tx
      .table<Trip>('trips')
      .toCollection()
      .modify((trip) => {
        trip.legs = withGeometrySource(trip).legs
      })
  })

/** Save a trip and the stations it references in one transaction. Returns the new trip id. */
export function saveTrip(trip: Trip, stations: Station[]): Promise<number> {
  return db.transaction('rw', db.trips, db.stations, async () => {
    await db.stations.bulkPut(stations)
    return (await db.trips.add(trip)) as number
  })
}

/** Replace a saved trip (e.g. after its stops were loaded), adding any new stations. */
export function updateTrip(id: number, trip: Trip, stations: Station[]): Promise<void> {
  return db.transaction('rw', db.trips, db.stations, async () => {
    await db.stations.bulkPut(stations)
    await db.trips.put({ ...trip, id })
  })
}

export function deleteTrip(id: number): Promise<void> {
  return db.trips.delete(id)
}
