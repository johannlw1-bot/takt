import { haversineKm } from '../../lib/geo'
import type { StopCandidate, StopKind } from '../types'
import { nameWithCityMatch, normalizeName, similarNames, textMatch } from './normalize'

/** Two results within this distance and with similar names are the same stop. */
export const DUPLICATE_KM = 0.3
/** Practically the same spot: one stop even when the names differ (local vs. English name). */
const SAME_SPOT_KM = 0.05
/** The exact same name: one stop within this distance (big stations have far-apart reference points). */
const SAME_NAME_KM = 1

const KIND_RANK: Record<StopKind, number> = { major: 2, station: 1, stop: 0 }

/** The better-ranked of two duplicates keeps its name; ids, city, country and time zone are combined. */
function combine(a: StopCandidate, b: StopCandidate): StopCandidate {
  const [first, second] = a.relevance >= b.relevance ? [a, b] : [b, a]
  // Both from the timetable (a coach stop beside the station): the bigger stop is the identity,
  // so "Spittal-Millstättersee" plans trains from the station, not from the FlixBus stop.
  const transitous = [a, b]
    .filter((x) => x.transitousId)
    .sort((x, y) => KIND_RANK[y.kind] - KIND_RANK[x.kind] || (y.modes?.length ?? 0) - (x.modes?.length ?? 0))[0]
  return {
    ...first,
    // A Transitous id makes the stop usable for timetable queries: prefer it as identity.
    id: transitous?.id ?? first.id,
    transitousId: transitous?.transitousId,
    // Transitous knows the exact boarding point; OSM often has the better city.
    lat: transitous?.lat ?? first.lat,
    lon: transitous?.lon ?? first.lon,
    altNames: [...new Set([...(first.altNames ?? []), second.name, ...(second.altNames ?? [])])].filter((n) => n !== first.name),
    city: first.city ?? second.city,
    country: first.country ?? second.country,
    tz: first.tz ?? second.tz,
    kind: KIND_RANK[a.kind] >= KIND_RANK[b.kind] ? a.kind : b.kind,
    sources: [...new Set([...first.sources, ...second.sources])],
    relevance: Math.max(a.relevance, b.relevance),
    modes: a.modes || b.modes ? [...new Set([...(a.modes ?? []), ...(b.modes ?? [])])] : undefined,
  }
}

/** Every name a stop is known by, normalized ("TOKYO", "Tōkyō" and "東京" for one station). */
const knownNames = (s: StopCandidate) => [s.name, ...(s.altNames ?? [])]

export function isDuplicate(a: StopCandidate, b: StopCandidate): boolean {
  const km = haversineKm([a.lon, a.lat], [b.lon, b.lat])
  if (km < SAME_SPOT_KM) return true
  if (km >= SAME_NAME_KM) return false
  const namesA = knownNames(a)
  const namesB = knownNames(b)
  const pairs = namesA.flatMap((x) => namesB.map((y) => [x, y] as const))
  if (pairs.some(([x, y]) => normalizeName(x) === normalizeName(y))) return true
  return km < DUPLICATE_KM && pairs.some(([x, y]) => similarNames(x, y))
}

/** Merge result lists from several sources, removing duplicates (name + distance < 300 m). */
export function mergeStops(lists: StopCandidate[][]): StopCandidate[] {
  const merged: StopCandidate[] = []
  for (const candidate of lists.flat()) {
    const i = merged.findIndex((m) => isDuplicate(m, candidate))
    if (i === -1) merged.push(candidate)
    else merged[i] = combine(merged[i], candidate)
  }
  return merged
}

/** Within this distance of the user a stop gets the full proximity bonus; it fades out to 50 km. */
const NEAR_KM = 2
const FAR_KM = 50

/**
 * Ranking: relevance to the query first (source rank and how well the name matches), then big
 * stations before small stops, nearness to the user as a bonus. Stable for equal scores.
 */
const allNames = (stop: StopCandidate) => [stop.name, ...(stop.altNames ?? [])]

/** How well the best of the stop's names matches the query. */
export const nameMatch = (stop: StopCandidate, query: string) =>
  Math.max(...allNames(stop).map((n) => Math.max(textMatch(query, n), nameWithCityMatch(query, n, stop.city))))

export function stopScore(stop: StopCandidate, query: string, near?: { lat: number; lon: number }): number {
  const relevance = 0.3 * stop.relevance + 0.5 * nameMatch(stop, query)
  let proximity = 0
  if (near) {
    const km = haversineKm([near.lon, near.lat], [stop.lon, stop.lat])
    proximity = km <= NEAR_KM ? 1 : km >= FAR_KM ? 0 : 1 - (km - NEAR_KM) / (FAR_KM - NEAR_KM)
  }
  // Found by both sources: a little more trustworthy.
  const agreement = stop.sources.length > 1 ? 0.05 : 0
  // A station from your own trips: you are likely to pick it again.
  const yours = stop.sources.includes('local') ? 0.1 : 0
  return relevance + 0.2 * KIND_RANK[stop.kind] + 0.2 * proximity + agreement + yours
}

/** All capitals, as some timetables write names ("TOKYO DISNEYLAND STATION"). */
const isShouting = (name: string) => /\p{Lu}{3}/u.test(name) && name === name.toUpperCase()

/** Good enough to keep when better matches exist: all typed words are in the name. */
const GOOD_MATCH = 0.6

/**
 * Show each stop under the name that matches what was typed ("Siam", not "สยาม"), drop weak
 * fuzzy hits when there are good ones (a typo alone keeps everything), then sort.
 */
export function rankStops(stops: StopCandidate[], query: string, near?: { lat: number; lon: number }): StopCandidate[] {
  const hasGood = stops.some((s) => nameMatch(s, query) >= GOOD_MATCH)
  return stops
    .filter((s) => !hasGood || nameMatch(s, query) >= GOOD_MATCH)
    .map((stop) => {
      // On a tie, a name in normal case beats one in capitals ("Tōkyō", not "TOKYO").
      const score = (n: string) => textMatch(query, n) + (isShouting(n) ? 0 : 0.001)
      const best = allNames(stop).reduce((a, b) => (score(b) > score(a) ? b : a))
      return best === stop.name ? stop : { ...stop, name: best, altNames: allNames(stop).filter((n) => n !== best) }
    })
    .map((stop, index) => ({ stop, index, score: stopScore(stop, query, near) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((s) => s.stop)
}
