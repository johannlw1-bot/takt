import type { Station } from '../../types/transit'
import type { StopCandidate } from '../types'
import { nameMatch, rankStops } from './merge'

/**
 * Stations from the user's own trips as a stop source: instant, and the only one offline.
 * They were found through Transitous or OpenStreetMap once, so they keep that identity.
 */
export function stationToCandidate(station: Station): StopCandidate {
  // Saved stations carry the Transitous id when one was known, else an "osm:…" id.
  const transitousId = station.id.startsWith('osm:') ? undefined : station.id
  return {
    id: station.id,
    name: station.name,
    lat: station.lat,
    lon: station.lon,
    city: station.city,
    country: station.country,
    tz: station.tz,
    kind: 'station',
    sources: ['local'],
    transitousId,
    relevance: 1,
  }
}

/** Good enough to suggest from your own stations: every typed word starts a word of the name. */
const LOCAL_MATCH = 0.6
const LOCAL_LIMIT = 5

/** The user's own stations that match what was typed, best first. */
export function searchLocalStops(text: string, stations: Station[], near?: { lat: number; lon: number }): StopCandidate[] {
  const candidates = stations.map(stationToCandidate).filter((s) => nameMatch(s, text) >= LOCAL_MATCH)
  return rankStops(candidates, text, near).slice(0, LOCAL_LIMIT)
}
