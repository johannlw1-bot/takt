import type { MotisItinerary } from '../api/transitous'
import type { GeometrySource, LonLat, TransportMode } from '../types/transit'

/**
 * Transitly separates three steps, each with its own sources and fallbacks:
 * finding a stop, finding the timetable, drawing the route. New sources plug in here.
 */

// --- Stops ---------------------------------------------------------------------------------

/** 'local': a station from the user's own trips (see stops/localStops.ts). */
export type StopSource = 'transitous' | 'osm' | 'local'

/** Big stations first, then other stations/terminals, then simple stops. */
export type StopKind = 'major' | 'station' | 'stop'

export interface StopCandidate {
  /** Transitous stop id, or "osm:<type><id>" for stops only OpenStreetMap knows. */
  id: string
  name: string
  /** Other names of the same stop from other sources (local vs. English, other scripts). */
  altNames?: string[]
  lat: number
  lon: number
  city?: string
  /** ISO 3166-1 alpha-2, upper case. */
  country?: string
  tz?: string
  kind: StopKind
  sources: StopSource[]
  /** Transitous stop id when known (timetable queries use it; otherwise the coordinates). */
  transitousId?: string
  /** 0–1: how well the source ranked it for the query. */
  relevance: number
  /** What serves this stop, when the source knows (Transitous does). */
  modes?: TransportMode[]
}

export interface StopSearchContext {
  language: string
  /** The user's position, only if already allowed (never asked for just for this). */
  near?: { lat: number; lon: number }
}

export interface StopSearchProvider {
  source: StopSource
  search(text: string, ctx: StopSearchContext, signal?: AbortSignal): Promise<StopCandidate[]>
}

// --- Timetable -----------------------------------------------------------------------------

export interface TimetableQuery {
  from: StopCandidate
  to: StopCandidate
  /** UTC ISO time; departure or arrival time depending on `arriveBy`. */
  time: string
  arriveBy: boolean
  /** Cursor from a previous result ("Früher" / "Später"). */
  pageCursor?: string
  maxTransfers?: number
  /** Seconds to search in after (or before, with arriveBy) `time`. */
  searchWindow?: number
}

export type TimetableResult =
  | { kind: 'ok'; itineraries: MotisItinerary[]; earlier?: string; later?: string }
  /** The source has no data for that date (only a window of timetables is loaded). */
  | { kind: 'outside-window'; window?: { from: string; to: string } }

export interface TimetableProvider {
  id: string
  plan(query: TimetableQuery, signal?: AbortSignal): Promise<TimetableResult>
}

// --- Route shape ---------------------------------------------------------------------------

export interface RouteShapeProvider {
  id: string
  /** What the stored geometry will be marked as. */
  source: GeometrySource
  supports(mode: TransportMode): boolean
  /** A line through `points` (start, stops in between, end), or null when the source has none. */
  shape(points: LonLat[], mode: TransportMode, signal?: AbortSignal): Promise<LonLat[] | null>
}
