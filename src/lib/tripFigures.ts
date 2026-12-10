import type { Station, Trip } from '../types/transit'
import { co2SavedKg } from './co2'
import { legKm } from './stats'

/** A trip's key figures, as the trip sheet and the share image show them. */
export function tripFigures(trip: Trip, stations: Map<string, Station>) {
  const km = trip.legs.reduce((sum, leg) => sum + legKm(leg, trip, stations), 0)
  const co2Kg = trip.legs.reduce((sum, leg) => sum + co2SavedKg(leg.mode, legKm(leg, trip, stations)), 0)
  const minutes = trip.arrival ? (Date.parse(trip.arrival) - Date.parse(trip.departure)) / 60_000 : 0
  return { km, co2Kg, minutes }
}
