import type { Trip, TransportMode } from '../types/transit'
import { zonedParts, zonedToUtcIso } from './timezone'

/** What the edit form can change. Times are wall-clock in the origin's time zone. */
export interface TripEdit {
  note: string
  /** Only for single-leg trips: */
  mode?: TransportMode
  line?: string
  date?: string
  departureTime?: string
  /** Empty: no arrival. */
  arrivalTime?: string
}

const shift = (iso: string | undefined, ms: number) => (iso && ms ? new Date(Date.parse(iso) + ms).toISOString() : iso)

/** Can this trip's times, mode and line be edited? (Multi-leg trips: only the note.) */
export const editableDetails = (trip: Trip) => trip.legs.length === 1

/**
 * Apply an edit. A new departure moves every time of the trip (leg, stops) by the same amount, so
 * duration and stop list stay consistent. An unchanged arrival moves along; a changed one is set as
 * entered (the next day if it would be before the departure, e.g. a night train).
 */
export function applyTripEdit(trip: Trip, edit: TripEdit, tz: string | undefined, now = new Date()): Trip {
  const note = edit.note.trim() || undefined
  const base: Trip = { ...trip, note, editedAt: now.toISOString() }
  if (!editableDetails(trip) || !edit.date || !edit.departureTime) return base
  const departure = zonedToUtcIso(edit.date, edit.departureTime, tz)
  const delta = Date.parse(departure) - Date.parse(trip.departure)
  let arrival: string | undefined
  // The arrival as it was (only the departure moved): it moves along, keeping the duration.
  if (edit.arrivalTime && trip.arrival && zonedParts(trip.arrival, tz).time === edit.arrivalTime) {
    arrival = shift(trip.arrival, delta)
  } else if (edit.arrivalTime) {
    arrival = zonedToUtcIso(edit.date, edit.arrivalTime, tz)
    if (Date.parse(arrival) <= Date.parse(departure)) arrival = new Date(Date.parse(arrival) + 86_400_000).toISOString()
  }
  const line = edit.line?.trim() || undefined
  const mode = edit.mode ?? trip.mode
  const leg = trip.legs[0]
  const stops = leg.stops?.map((s) => ({ ...s, arrival: shift(s.arrival, delta), departure: shift(s.departure, delta) }))
  if (stops?.length && arrival) stops[stops.length - 1] = { ...stops[stops.length - 1], arrival }
  return {
    ...base,
    mode,
    line,
    departure,
    arrival,
    legs: [{ ...leg, mode, line, departure, arrival, stops }],
  }
}
