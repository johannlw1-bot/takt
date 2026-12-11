/**
 * The six transport categories. Each maps to a color token in tokens.css.
 * Which vehicle belongs where is decided in src/lib/modes.ts.
 */
export const TRANSPORT_MODES = ['train', 'metro', 'tram', 'bus', 'ferry', 'cable-car'] as const

export type TransportMode = (typeof TRANSPORT_MODES)[number]

/** CSS variable name holding the color for a mode, e.g. `var(--mode-tram)`. */
export const modeColorVar = (mode: TransportMode) => `var(--mode-${mode})`

export type LonLat = [number, number]

export interface Station {
  id: string
  name: string
  /** Short station code, e.g. "NYP". Derived from the name when missing. */
  code?: string
  /** City / locality the station belongs to, used for map labels. */
  city?: string
  /** ISO 3166-1 alpha-2 country code, e.g. "AT". */
  country?: string
  /** IANA time zone, e.g. "Europe/Vienna". Times are displayed in station-local time. */
  tz?: string
  lat: number
  lon: number
}

/** A stop of a leg, in travel order (the first is where you got on, the last where you got off). */
export interface Stop {
  /** Stop id from Transitous; for unknown stops a "lat,lon" key. */
  id: string
  name: string
  lat: number
  lon: number
  /** ISO 8601. Missing at the first stop (arrival) and the last (departure), or when unknown. */
  arrival?: string
  departure?: string
  /** IANA time zone of the stop. */
  tz?: string
}

/** One vehicle ride within a trip. */
/**
 * Where a leg's line comes from: the timetable's track, road or rail routing over OpenStreetMap,
 * a line through the stops, or a great-circle arc. Stored so routes can be improved later.
 */
export type GeometrySource = 'timetable' | 'road' | 'rail' | 'stops' | 'arc'

export interface Leg {
  mode: TransportMode
  line?: string
  headsign?: string
  operator?: string
  fromId: string
  toId: string
  /** ISO 8601 timestamps (UTC or with offset). */
  departure: string
  arrival?: string
  /** Route geometry as [lon, lat] pairs (full resolution). Missing → through the stops, or an arc. */
  geometry?: LonLat[]
  /** Where `geometry` (or the drawn fallback) comes from (DB v6+). */
  geometrySource?: GeometrySource
  distanceKm?: number
  /** Every stop of the ride incl. both ends, in travel order (DB v5+). */
  stops?: Stop[]
  /** true when stops and geometry came from a Transitous connection; else only the ends are known. */
  detailed?: boolean
  /** Transitous/MOTIS trip id of the vehicle run (for check-in and reloading). */
  tripId?: string
}

export interface Trip {
  /** Auto-incremented by Dexie. */
  id?: number
  /** Dominant mode (longest leg), used for the ticket color. */
  mode: TransportMode
  /** Line label for the ticket, e.g. "RJ 659" or "S1 › RJX 636". */
  line?: string
  originId: string
  destinationId: string
  departure: string
  arrival?: string
  distanceKm?: number
  transfers?: number
  legs: Leg[]
  source: 'transitous' | 'manual' | 'demo'
  createdAt: string
  /** A line of the user's own ("Nebel über dem Wörthersee"). Not indexed: no schema change. */
  note?: string
  /** When the user last edited the trip by hand. */
  editedAt?: string
  /** When the user confirmed riding a trip they had planned ahead (see missedPlan). Not indexed. */
  confirmedAt?: string
}
