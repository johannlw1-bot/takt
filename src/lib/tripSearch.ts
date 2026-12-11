import type { Station, Trip } from '../types/transit'

/** Lower case, without accents: "Wörthersee" is found by "worthersee". */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Everything a trip can be found by: its stations and stops, lines, operator and note. */
function haystack(trip: Trip, stations: Map<string, Station>): string {
  const parts = [stations.get(trip.originId)?.name, stations.get(trip.destinationId)?.name, trip.line, trip.note]
  for (const leg of trip.legs) {
    parts.push(leg.line, leg.headsign, leg.operator, stations.get(leg.fromId)?.name, stations.get(leg.toId)?.name)
    for (const stop of leg.stops ?? []) parts.push(stop.name)
  }
  return fold(parts.filter(Boolean).join(' '))
}

/** The trips matching every word of the query (in any order); all of them for an empty query. */
export function searchTrips(trips: Trip[], stations: Map<string, Station>, query: string): Trip[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return trips
  return trips.filter((trip) => {
    const text = haystack(trip, stations)
    return words.every((w) => text.includes(w))
  })
}
