import type { TransportMode } from '../../types/transit'

/**
 * A network whose lines can be collected (profile → "Networks"). A new network is one file in
 * this folder plus one line in index.ts.
 */
export interface Network {
  id: string
  /** Proper name in both app languages. */
  name: { en: string; de: string }
  /** Which legs can count: their mode must be one of these. */
  modes: TransportMode[]
  /** Rough area [west, south, east, north]: the leg must start or end inside it. */
  bbox: [number, number, number, number]
  /** Line codes as the timetable writes them ("U1", "49", "S2"), in display order. */
  lines: string[]
  /** As of when the line list is correct (lines open and close). */
  asOf: string
}
