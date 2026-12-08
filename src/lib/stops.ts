import type { Leg, Station, Stop, Trip } from '../types/transit'

/** The two ends of a leg as stops (all we know without a Transitous connection). */
export function endpointStops(leg: Leg, stations: Map<string, Station>): Stop[] {
  const stop = (id: string, times: Pick<Stop, 'arrival' | 'departure'>): Stop[] => {
    const s = stations.get(id)
    return s ? [{ id, name: s.name, lat: s.lat, lon: s.lon, tz: s.tz, ...times }] : []
  }
  return [...stop(leg.fromId, { departure: leg.departure }), ...stop(leg.toId, { arrival: leg.arrival })]
}

/** The trip with stops on every leg: existing ones are kept, missing ones become the two ends. */
export function withStops<T extends Pick<Trip, 'legs'>>(trip: T, stations: Map<string, Station>): T {
  const legs = (trip.legs ?? []).map((leg) => (leg.stops?.length ? leg : { ...leg, stops: endpointStops(leg, stations) }))
  return { ...trip, legs }
}

/** Stops of a leg for display: the stored ones, or the two ends. */
export function stopsOf(leg: Leg, stations: Map<string, Station>): Stop[] {
  return leg.stops?.length ? leg.stops : endpointStops(leg, stations)
}

/** Whether the trip could be completed from Transitous (stops in between and the real route). */
export function needsDetails(trip: Trip): boolean {
  return trip.source !== 'demo' && trip.legs.some((leg) => !leg.detailed)
}
