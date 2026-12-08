/** Transport modes supported by takt. Each maps to a color token in tokens.css. */
export const TRANSPORT_MODES = [
  'long-distance',
  'regional',
  'metro',
  'tram',
  'bus',
  'ferry',
  'cable-car',
] as const

export type TransportMode = (typeof TRANSPORT_MODES)[number]

/** CSS variable name holding the color for a mode, e.g. `var(--mode-tram)`. */
export const modeColorVar = (mode: TransportMode) => `var(--mode-${mode})`

export interface Station {
  id: string
  name: string
  /** Short code shown in Departure Mono, e.g. "WIEN HBF" or "VIE". */
  code?: string
  lat: number
  lon: number
}

export interface Trip {
  /** Auto-incremented by Dexie. */
  id?: number
  mode: TransportMode
  line?: string
  originId: string
  destinationId: string
  /** ISO 8601 timestamps. */
  departure: string
  arrival?: string
  distanceKm?: number
  /** Route geometry as [lon, lat] pairs. */
  path?: [number, number][]
  createdAt: string
}
