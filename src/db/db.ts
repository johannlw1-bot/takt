import Dexie, { type EntityTable } from 'dexie'
import type { Station, Trip } from '../types/transit'

/** Local-first database. All user data lives here; nothing is sent to a server. */
export const db = new Dexie('takt') as Dexie & {
  trips: EntityTable<Trip, 'id'>
  stations: EntityTable<Station, 'id'>
}

db.version(1).stores({
  trips: '++id, mode, departure, originId, destinationId',
  stations: 'id, name',
})
