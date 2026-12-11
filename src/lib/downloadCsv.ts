import { db } from '../db/db'
import { tripsToCsv } from './csvExport'

/** All trips as a spreadsheet (CSV) download. Not a backup: tracks and stops stay behind. */
export async function downloadCsv(): Promise<void> {
  const [trips, stations] = await Promise.all([db.trips.toArray(), db.stations.toArray()])
  const blob = new Blob([tripsToCsv(trips, new Map(stations.map((s) => [s.id, s])))], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: `transitly-trips-${new Date().toISOString().slice(0, 10)}.csv` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
