import Dexie, { type EntityTable } from 'dexie'
import { migrateTrip } from '../lib/modes'
import type { SettingRow } from '../settings/settings'
import type { Station, Trip } from '../types/transit'

/** Local-first database. All user data lives here; nothing is sent to a server. */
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

/** Save a trip and the stations it references in one transaction. Returns the new trip id. */
export function saveTrip(trip: Trip, stations: Station[]): Promise<number> {
  return db.transaction('rw', db.trips, db.stations, async () => {
    await db.stations.bulkPut(stations)
    return (await db.trips.add(trip)) as number
  })
}

export function deleteTrip(id: number): Promise<void> {
  return db.trips.delete(id)
}
