import type { MotisItinerary, MotisPlace } from '../api/transitous'
import type { StopCandidate } from '../providers/types'
import { courseStops } from './checkIn'

/** A ride you're checked in to. Kept in the settings table, so it survives a restart. */
export interface ActiveRide {
  course: MotisItinerary
  /** Index in the course where you got on. */
  board: number
  /** Where you'll get off, once chosen. */
  alight?: number
  /** The stop you picked (its name and place are kept for the saved trip). */
  stop: StopCandidate
  checkedInAt: string
}

/** When the vehicle leaves / reaches a stop (real time if known, else scheduled). */
export const departs = (p: MotisPlace) => Date.parse(p.departure ?? p.scheduledDeparture ?? p.arrival ?? '')
export const arrives = (p: MotisPlace) => Date.parse(p.arrival ?? p.scheduledArrival ?? p.departure ?? '')

export interface RideState {
  phase: 'before' | 'riding' | 'arrived'
  /** Index of the next stop to come (the boarding stop before departure). */
  next: number
  /** Where the ride ends: the chosen stop, else the end of the line. */
  target: number
  /** 0 at departure, 1 on arrival at the target. */
  progress: number
  /** Minutes to departure (before) or to arrival at the target (riding); 0 when arrived. */
  minutes: number
}

/** Where the ride stands at `now`, by the timetable. */
export function rideState(ride: ActiveRide, now: Date): RideState {
  const stops = courseStops(ride.course.legs[0])
  const target = ride.alight ?? stops.length - 1
  const start = departs(stops[ride.board])
  const end = arrives(stops[target])
  const t = now.getTime()
  if (t < start) return { phase: 'before', next: ride.board, target, progress: 0, minutes: Math.ceil((start - t) / 60_000) }
  if (t >= end) return { phase: 'arrived', next: target, target, progress: 1, minutes: 0 }
  let next = ride.board + 1
  while (next < target && departs(stops[next]) <= t) next++
  return { phase: 'riding', next, target, progress: (t - start) / (end - start), minutes: Math.ceil((end - t) / 60_000) }
}

/**
 * "Aussteigen" now: the last stop reached by the timetable (at least the one after boarding),
 * or the chosen stop once you're there.
 */
export function alightNow(ride: ActiveRide, now: Date): number {
  const state = rideState(ride, now)
  if (state.phase === 'arrived') return state.target
  if (state.phase === 'before') return ride.board + 1
  const stops = courseStops(ride.course.legs[0])
  // At a stop right now (arrived, not yet left): that one; otherwise the last one passed.
  const atNext = arrives(stops[state.next]) <= now.getTime()
  return Math.max(ride.board + 1, atNext ? state.next : state.next - 1)
}

/** Is a stored value a usable ride? (Old versions or an interrupted write may leave anything.) */
export function isActiveRide(value: unknown): value is ActiveRide {
  const r = value as ActiveRide | null
  const leg = r?.course?.legs?.[0]
  if (!leg?.from || !leg.to || typeof r!.board !== 'number' || !r!.stop) return false
  const count = (leg.intermediateStops?.length ?? 0) + 2
  return r!.board >= 0 && r!.board < count - 1 && (r!.alight == null || (r!.alight > r!.board && r!.alight < count))
}
