import type { LonLat } from '../types/transit'
import { courseStops, nearestIndex } from './checkIn'
import { arrives, departs, rideState, type ActiveRide } from './liveRide'
import { decodePolyline } from './polyline'
import { prepareTrack, replayAt } from './replay'

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1)

/**
 * Where the vehicle is about now, by the timetable: at the stop before departure and on arrival,
 * in between moved along the track (or the straight line) by the time between the two stops.
 */
export function livePosition(ride: ActiveRide, now: Date): LonLat {
  const leg = ride.course.legs[0]
  const stops = courseStops(leg)
  const at = (i: number): LonLat => [stops[i].lon, stops[i].lat]
  const state = rideState(ride, now)
  if (state.phase === 'before') return at(ride.board)
  if (state.phase === 'arrived') return at(state.target)

  const prev = state.next - 1
  const next = state.next
  const leave = departs(stops[prev])
  const reach = arrives(stops[next])
  const fraction = reach > leave ? clamp01((now.getTime() - leave) / (reach - leave)) : 1

  if (leg.legGeometry) {
    const line = decodePolyline(leg.legGeometry.points, leg.legGeometry.precision)
    const i = nearestIndex(line, at(prev), 0)
    const cut = line.slice(i, nearestIndex(line, at(next), i) + 1)
    if (cut.length > 1) return replayAt(prepareTrack(cut), fraction).dot
  }
  const [a, b] = [at(prev), at(next)]
  return [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction]
}

/** The ridden part of the course (boarding stop to target) as a line: the track, else stop to stop. */
export function rideTrack(ride: ActiveRide): LonLat[] {
  const leg = ride.course.legs[0]
  const stops = courseStops(leg).slice(ride.board, (ride.alight ?? Infinity) + 1)
  const ends: LonLat[] = stops.map((s) => [s.lon, s.lat])
  if (!leg.legGeometry || ends.length < 2) return ends
  const line = decodePolyline(leg.legGeometry.points, leg.legGeometry.precision)
  const i = nearestIndex(line, ends[0], 0)
  const cut = line.slice(i, nearestIndex(line, ends[ends.length - 1], i) + 1)
  return cut.length > 1 ? cut : ends
}
