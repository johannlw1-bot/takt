import type { Station, Trip } from '../types/transit'
import { realTrips } from './stats'
import { zonedParts } from './timezone'

/** The import's columns first; distance and minutes for your own sums (the import skips them). */
const HEADER = ['date', 'from', 'to', 'departure', 'arrival', 'mode', 'line', 'note', 'distance_km', 'minutes']

/** A field as CSV: quoted when it holds a comma, quote or line break. */
const field = (value: string) => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

/**
 * All real trips as a CSV table (oldest first), with the columns the CSV import reads – so a
 * spreadsheet can be edited and read back. Dates and times are station-local.
 */
export function tripsToCsv(trips: Trip[], stations: Map<string, Station>): string {
  const rows = [...realTrips(trips)]
    .sort((a, b) => a.departure.localeCompare(b.departure))
    .map((trip) => {
      const tz = stations.get(trip.originId)?.tz
      const dep = zonedParts(trip.departure, tz)
      const arr = trip.arrival ? zonedParts(trip.arrival, stations.get(trip.destinationId)?.tz ?? tz).time : ''
      const lines = trip.legs.map((leg) => leg.line).filter(Boolean).join(' / ') || trip.line || ''
      return [
        dep.date,
        stations.get(trip.originId)?.name ?? trip.originId,
        stations.get(trip.destinationId)?.name ?? trip.destinationId,
        dep.time,
        arr,
        trip.mode,
        lines,
        trip.note ?? '',
        // Whole numbers: no decimal comma/point for spreadsheets to misread.
        trip.distanceKm != null ? String(Math.round(trip.distanceKm)) : '',
        trip.arrival ? String(Math.round((Date.parse(trip.arrival) - Date.parse(trip.departure)) / 60_000)) : '',
      ]
    })
  // A BOM, so spreadsheet apps read the umlauts as UTF-8.
  return '﻿' + [HEADER, ...rows].map((row) => row.map(field).join(',')).join('\r\n') + '\r\n'
}
