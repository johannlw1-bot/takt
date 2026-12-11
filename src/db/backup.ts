import type { Station, Trip } from '../types/transit'
import { earlierIso } from '../lib/memberSince'
import { migrateTrip } from '../lib/modes'
import { withStops } from '../lib/stops'
import { withGeometrySource } from '../providers/shapes/resolveShape'
import { db } from './db'

/**
 * File format of a Transitly export. Bump `version` on incompatible changes. `app` stays 'takt' (the
 * app's former name): it identifies the format, so files from before the rename keep importing.
 */
interface TaktExport {
  app: 'takt'
  version: 1
  exportedAt: string
  trips: Trip[]
  stations: Station[]
  /** Since when this person uses Transitly (optional: older exports lack it). */
  memberSince?: string
}

/** All trips, their stations and the member-since date as a downloadable JSON file. */
export async function exportData(): Promise<{ filename: string; blob: Blob }> {
  const [trips, stations, member] = await Promise.all([db.trips.toArray(), db.stations.toArray(), db.settings.get('memberSince')])
  const memberSince = typeof member?.value === 'string' && member.value ? member.value : undefined
  const data: TaktExport = { app: 'takt', version: 1, exportedAt: new Date().toISOString(), trips, stations, memberSince }
  const date = data.exportedAt.slice(0, 10)
  return {
    filename: `transitly-trips-${date}.json`,
    blob: new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  }
}

export class ImportError extends Error {}

const tripKey = (t: Trip) => `${t.departure}|${t.originId}|${t.destinationId}`

/** What an import did: trips added, already there, and entries it couldn't read. */
export interface ImportReport {
  added: number
  duplicates: number
  unreadable: number
}

/**
 * Merge an export file into the local database. Trips that already exist (same departure, origin
 * and destination) are skipped. Returns the number of trips added.
 */
export async function importData(text: string): Promise<number> {
  return (await importDataReport(text)).added
}

/** Like importData, with what was skipped and why. */
export async function importDataReport(text: string): Promise<ImportReport> {
  let data: Partial<TaktExport>
  try {
    data = JSON.parse(text)
  } catch {
    throw new ImportError('not json')
  }
  if (data?.app !== 'takt' || !Array.isArray(data.trips) || !Array.isArray(data.stations)) {
    throw new ImportError('not a takt export')
  }
  const trips = data.trips.filter((t) => t && typeof t.departure === 'string' && Array.isArray(t.legs))
  const stations = data.stations.filter((s) => s && typeof s.id === 'string' && Number.isFinite(s.lat))
  const stationIndex = new Map(stations.map((s) => [s.id, s]))
  const unreadable = data.trips.length - trips.length

  return db.transaction('rw', db.trips, db.stations, db.settings, async () => {
    // Merging two histories: the person has been a member since the earlier of both dates.
    if (typeof data.memberSince === 'string') {
      const local = (await db.settings.get('memberSince'))?.value
      const merged = earlierIso(typeof local === 'string' ? local : undefined, data.memberSince)
      if (merged && merged !== local) await db.settings.put({ key: 'memberSince', value: merged })
    }
    const existing = new Set((await db.trips.toArray()).map(tripKey))
    const real = trips.filter((t) => t.source !== 'demo')
    const fresh = real
      // Not on this device yet, and not twice in the file either.
      .filter((t) => !existing.has(tripKey(t)) && existing.add(tripKey(t)))
      // Ids are local to each device: let Dexie assign new ones.
      // Older exports use the old modes: map them to the current categories.
      // Exports from before v5 have no stops: add the two ends of every leg.
      .map(({ id: _id, ...trip }) => withGeometrySource(withStops(migrateTrip(trip as Trip), stationIndex)))
    await db.stations.bulkPut(stations)
    await db.trips.bulkAdd(fresh)
    return { added: fresh.length, duplicates: real.length - fresh.length, unreadable }
  })
}

/** Remove every trip, station and setting from this device. */
export function clearAllData(): Promise<void> {
  return db.transaction('rw', db.trips, db.stations, db.settings, async () => {
    await Promise.all([db.trips.clear(), db.stations.clear(), db.settings.clear()])
  })
}
