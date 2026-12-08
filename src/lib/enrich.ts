import { placeParam, planTrip } from '../api/transitous'
import type { Station, Trip } from '../types/transit'
import { matchItinerary, mergeDetails } from './matchItinerary'

export type EnrichResult = { status: 'ok'; trip: Trip } | { status: 'not-found' | 'offline' | 'error' }

/** Manual times are rough: ± 60 min. A trip once picked from Transitous: its exact run. */
const toleranceFor = (trip: Trip) => (trip.source === 'manual' ? 60 : 3)

/**
 * Complete a trip with its stops and real route from Transitous: find the connection with the same
 * stops, mode and (about) the same time. Only works while the timetable still has that day.
 * Never throws: offline and errors are results the UI can explain.
 */
export async function enrichTrip(trip: Trip, stations: Map<string, Station>, signal?: AbortSignal): Promise<EnrichResult> {
  if (!navigator.onLine) return { status: 'offline' }
  const tolerance = toleranceFor(trip)
  try {
    const plan = await planTrip(
      {
        fromId: placeParam(stations.get(trip.originId) ?? { id: trip.originId, lat: 0, lon: 0 }),
        toId: placeParam(stations.get(trip.destinationId) ?? { id: trip.destinationId, lat: 0, lon: 0 }),
        time: new Date(Date.parse(trip.departure) - tolerance * 60_000).toISOString(),
        maxTransfers: trip.legs.length - 1,
        searchWindow: tolerance * 2 * 60 + 60,
      },
      signal,
    )
    const it = matchItinerary(trip, plan.itineraries, stations, tolerance)
    return it ? { status: 'ok', trip: mergeDetails(trip, it, stations) } : { status: 'not-found' }
  } catch (err) {
    if (signal?.aborted) return { status: 'error' }
    console.warn('Loading trip details failed', err)
    return { status: navigator.onLine ? 'error' : 'offline' }
  }
}
