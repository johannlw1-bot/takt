import type { TransportMode } from '../types/transit'
import { parseCsv } from './csv'

/** One trip as read from a spreadsheet; stations are still names. */
export interface CsvTrip {
  /** Line number in the file (1 = header), for messages. */
  line: number
  from: string
  to: string
  date: string
  departureTime: string
  arrivalTime?: string
  mode: TransportMode
  lineName?: string
  note?: string
}

export interface CsvReadResult {
  trips: CsvTrip[]
  /** Rows that could not be read, with the reason (an i18n key). */
  skipped: { line: number; reason: 'missing' | 'date' }[]
  /** No usable header (needs at least from, to and a departure). */
  unknownFormat: boolean
}

/** Header names people use, lower case, in German and English. */
const COLUMNS: Record<keyof Omit<CsvTrip, 'line'>, string[]> = {
  from: ['from', 'origin', 'start', 'von', 'abfahrtsort', 'startbahnhof', 'origin_name', 'departure_station'],
  to: ['to', 'destination', 'nach', 'ziel', 'zielbahnhof', 'destination_name', 'arrival_station'],
  date: ['date', 'datum', 'day', 'tag'],
  departureTime: ['departure', 'departure_time', 'abfahrt', 'abfahrtszeit', 'dep', 'start_time', 'time', 'zeit'],
  arrivalTime: ['arrival', 'arrival_time', 'ankunft', 'ankunftszeit', 'arr', 'end_time'],
  mode: ['mode', 'type', 'category', 'verkehrsmittel', 'art', 'kategorie'],
  lineName: ['line', 'linie', 'train', 'zug', 'number', 'nummer', 'linename', 'line_name'],
  note: ['note', 'notes', 'notiz', 'comment', 'kommentar', 'body', 'status'],
}

const MODES: [RegExp, TransportMode][] = [
  [/^(u-?bahn|metro|subway|underground)/i, 'metro'],
  [/^(tram|straßenbahn|strassenbahn|strab|bim|light ?rail)/i, 'tram'],
  [/(bus)/i, 'bus'],
  [/^(ferry|fähre|faehre|schiff|boat|ship)/i, 'ferry'],
  [/^(cable|seilbahn|gondel|gondola|funicular|standseilbahn)/i, 'cable-car'],
]

const modeOf = (value: string): TransportMode => MODES.find(([re]) => re.test(value))?.[1] ?? 'train'

/** "2026-03-02", "02.03.2026", "2.3.26" → "2026-03-02"; null if not a date. */
function isoDate(value: string): string | null {
  let m = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  m = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4})$/)
  if (m) return `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return null
}

/** "7:05", "07:05:00", or the time part of "2026-03-02T07:05" / "2026-03-02 07:05" → "07:05". */
function clock(value: string): string | null {
  const m = value.match(/(?:^|[T ])(\d{1,2}):(\d{2})/)
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null
}

/** Read trips from CSV text: one row per trip, columns found by their header names. */
export function readCsvTrips(text: string): CsvReadResult {
  const [header = [], ...rows] = parseCsv(text)
  const names = header.map((h) => h.toLowerCase().replace(/^"|"$/g, '').trim())
  const col = Object.fromEntries(
    Object.entries(COLUMNS).map(([key, aliases]) => [key, names.findIndex((n) => aliases.includes(n))]),
  ) as Record<keyof typeof COLUMNS, number>
  if (col.from < 0 || col.to < 0 || col.departureTime < 0) return { trips: [], skipped: [], unknownFormat: true }

  const trips: CsvTrip[] = []
  const skipped: CsvReadResult['skipped'] = []
  rows.forEach((row, i) => {
    const line = i + 2
    const get = (k: keyof typeof COLUMNS) => (col[k] >= 0 ? (row[col[k]] ?? '').trim() : '')
    const departure = get('departureTime')
    // The date may sit in its own column or inside the departure ("2026-03-02 07:05").
    const date = isoDate(get('date')) ?? isoDate(departure)
    const departureTime = clock(departure)
    if (!get('from') || !get('to') || !departure) return skipped.push({ line, reason: 'missing' })
    if (!date || !departureTime) return skipped.push({ line, reason: 'date' })
    trips.push({
      line,
      from: get('from'),
      to: get('to'),
      date,
      departureTime,
      arrivalTime: clock(get('arrivalTime')) ?? undefined,
      mode: modeOf(get('mode')),
      lineName: get('lineName') || undefined,
      note: get('note') || undefined,
    })
  })
  return { trips, skipped, unknownFormat: false }
}
