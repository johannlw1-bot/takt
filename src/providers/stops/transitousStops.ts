import { geocodeStops, reverseGeocodeStops, type GeocodeMatch } from '../../api/transitous'
import { fromMotisMode } from '../../lib/modes'
import type { StopCandidate, StopKind, StopSearchProvider } from '../types'

const MAJOR_MODES = ['HIGHSPEED_RAIL', 'LONG_DISTANCE', 'NIGHT_RAIL']
const STATION_MODES = ['REGIONAL_RAIL', 'REGIONAL_FAST_RAIL', 'SUBURBAN', 'RAIL', 'SUBWAY', 'METRO', 'FERRY', 'AERIAL_LIFT', 'FUNICULAR']

export function transitousKind(modes: string[] = []): StopKind {
  if (modes.some((m) => MAJOR_MODES.includes(m))) return 'major'
  if (modes.some((m) => STATION_MODES.includes(m))) return 'station'
  return 'stop'
}

export function fromGeocodeMatch(m: GeocodeMatch, index: number, count: number): StopCandidate {
  return {
    id: m.id,
    name: m.name,
    lat: m.lat,
    lon: m.lon,
    city: m.areas?.find((a) => a.default)?.name,
    country: m.country?.toUpperCase(),
    tz: m.tz,
    kind: transitousKind(m.modes),
    modes: [...new Set((m.modes ?? []).map(fromMotisMode).filter((x) => x != null))],
    sources: ['transitous'],
    transitousId: m.id,
    // The source's own order is its relevance: first 1, last 0.5.
    relevance: count > 1 ? 1 - (0.5 * index) / (count - 1) : 1,
  }
}

/** Transitous (MOTIS) geocoder: stops that have timetables. */
export const transitousStops: StopSearchProvider = {
  source: 'transitous',
  async search(text, { language, near }, signal) {
    const matches = (await geocodeStops(text, language, signal, near)).filter((m) => m.type === 'STOP')
    return matches.map((m, i) => fromGeocodeMatch(m, i, matches.length))
  },
}

/** Stops with timetables near a point (closest first), for attaching an OSM-only stop. */
export async function transitousStopsNear(lat: number, lon: number, signal?: AbortSignal): Promise<StopCandidate[]> {
  const matches = (await reverseGeocodeStops(lat, lon, signal)).filter((m) => m.type === 'STOP')
  return matches.map((m, i) => fromGeocodeMatch(m, i, matches.length))
}
