import type { MotisItinerary, MotisLeg, MotisPlace, MotisStopTime } from '../api/transitous'
import type { StopCandidate } from '../providers/types'
import type { LonLat, TransportMode, Trip, Station } from '../types/transit'
import { haversineKm, lineLengthKm } from './geo'
import { itineraryToTrip, legLine, toTransportMode } from './itinerary'
import { decodePolyline } from './polyline'

/** The board shows departures from this long ago… */
export const BOARD_PAST_MIN = 10
/** …up to this far ahead. */
export const BOARD_AHEAD_MIN = 60

/** One row of the departure board. */
export interface Departure {
  tripId: string
  /** When it leaves (real time if known), and as planned. */
  time: string
  scheduled: string
  realTime: boolean
  cancelled: boolean
  mode: TransportMode
  line?: string
  headsign?: string
  /** The platform-level stop it leaves from (to find it in the trip's course). */
  stopId?: string
}

const ALL_CAPS = /^[^a-zäöüß]*$/

/** How good a row is when feeds overlap: a line with a number, a headsign not in capitals. */
const quality = (s: MotisStopTime) =>
  (/[A-Za-z]+\s*\d/.test(s.displayName ?? '') ? 2 : 0) + (s.headsign && !ALL_CAPS.test(s.headsign) ? 1 : 0)

/** The train or run number: "NJ 40236" → "40236", "000236" → "236". */
const runNumber = (s: MotisStopTime) => (s.tripShortName ?? s.displayName ?? '').match(/(\d+)\D*$/)?.[1]?.replace(/^0+/, '')
/** First word of the destination, lower case: "Roma, Stazione di Roma Tiburtina" → "roma". */
const destWord = (s: MotisStopTime) => s.headsign?.toLowerCase().match(/[\p{L}\d]+/u)?.[0]
/** A line name as timetables write it cleanly: "RJ 215", "S1", "49". */
const clean = (line?: string) => !!line && /^([A-Za-z]+\s*)?\d+$/.test(line)

/** Two board rows the same minute: the same physical departure, listed by two feeds? */
function sameRun(a: MotisStopTime, b: MotisStopTime): boolean {
  const na = runNumber(a)
  const nb = runNumber(b)
  if (na && na === nb) return true
  if (!destWord(a) || destWord(a) !== destWord(b)) return false
  const la = a.displayName
  const lb = b.displayName
  return la === lb || !clean(la) || !clean(lb) || (!!na && !!nb && na.slice(-3) === nb.slice(-3))
}

/**
 * The departure board: transit only, from `BOARD_PAST_MIN` ago to `BOARD_AHEAD_MIN` ahead, and one
 * row per real departure. Several feeds list the same train (ÖBB, the German DELFI feed,
 * Trenitalia): rows the same minute that are the same run are merged, the best-described one wins.
 */
export function departureBoard(stopTimes: MotisStopTime[], now: Date): Departure[] {
  const from = now.getTime() - BOARD_PAST_MIN * 60_000
  const to = now.getTime() + BOARD_AHEAD_MIN * 60_000
  const groups: MotisStopTime[][] = []
  for (const s of stopTimes) {
    const at = s.place.departure ?? s.place.scheduledDeparture
    if (!at || !toTransportMode(s.mode)) continue
    const t = Date.parse(at)
    if (t < from || t > to) continue
    const minute = at.slice(0, 16)
    const group = groups.find((g) => (g[0].place.departure ?? g[0].place.scheduledDeparture)!.slice(0, 16) === minute && g.some((o) => sameRun(o, s)))
    if (group) group.push(s)
    else groups.push([s])
  }
  return groups
    .map((g) => g.reduce((best, s) => (quality(s) > quality(best) ? s : best)))
    .map((s) => ({
      tripId: s.tripId,
      time: s.place.departure ?? s.place.scheduledDeparture!,
      scheduled: s.place.scheduledDeparture ?? s.place.departure!,
      realTime: s.realTime,
      cancelled: !!(s.cancelled || s.tripCancelled || s.place.cancelled),
      mode: toTransportMode(s.mode)!,
      line: s.displayName ?? s.routeShortName ?? s.tripShortName,
      headsign: s.headsign,
      stopId: s.place.stopId,
    }))
    .sort((a, b) => a.time.localeCompare(b.time))
}

/** Every stop of a trip's course in order (first, in between, last). */
export function courseStops(leg: MotisLeg): MotisPlace[] {
  return [
    { ...leg.from, departure: leg.from.departure ?? leg.startTime },
    ...(leg.intermediateStops ?? []),
    { ...leg.to, arrival: leg.to.arrival ?? leg.endTime },
  ]
}

/** Where in the course you got on: the stop the board row is for (by id, else the nearest in time). */
export function boardingIndex(stops: MotisPlace[], departure: Departure): number {
  const byId = stops.findIndex((p) => departure.stopId && (p.stopId === departure.stopId || p.parentId === departure.stopId))
  if (byId >= 0 && byId < stops.length - 1) return byId
  const at = Date.parse(departure.scheduled)
  let best = 0
  stops.slice(0, -1).forEach((p, i) => {
    const t = Date.parse(p.scheduledDeparture ?? p.departure ?? '')
    const b = Date.parse(stops[best].scheduledDeparture ?? stops[best].departure ?? '')
    if (Math.abs(t - at) < Math.abs(b - at)) best = i
  })
  return best
}

/** The point of `line` nearest to `p`, searching from index `from` on (tracks can loop). */
export function nearestIndex(line: LonLat[], p: LonLat, from: number): number {
  let best = from
  let bestKm = Infinity
  for (let i = from; i < line.length; i++) {
    const km = haversineKm(line[i], p)
    if (km < bestKm) {
      bestKm = km
      best = i
    }
  }
  return best
}

/**
 * The ridden part of a trip as a Transitly trip: from the boarding stop to the stop you got off,
 * with the stops in between and the track cut to that section. Only that part is stored.
 */
export function checkInTrip(course: MotisItinerary, board: number, alight: number, known: StopCandidate[]): { trip: Trip; stations: Station[] } {
  const full = course.legs[0]
  const stops = courseStops(full)
  if (!(board >= 0 && alight > board && alight < stops.length)) throw new RangeError('bad section')
  const from = stops[board]
  const to = stops[alight]
  const section: MotisLeg = {
    ...full,
    from,
    to,
    intermediateStops: stops.slice(board + 1, alight),
    startTime: from.departure ?? from.scheduledDeparture!,
    endTime: to.arrival ?? to.scheduledArrival!,
    legGeometry: undefined,
    displayName: legLine(full),
  }
  const result = itineraryToTrip(
    { startTime: section.startTime, endTime: section.endTime, duration: 0, transfers: 0, legs: [section] },
    known,
  )
  if (full.legGeometry) {
    const line = decodePolyline(full.legGeometry.points, full.legGeometry.precision)
    const i = nearestIndex(line, [from.lon, from.lat], 0)
    const j = nearestIndex(line, [to.lon, to.lat], i)
    const cut = line.slice(i, j + 1)
    if (cut.length > 1) {
      const leg = result.trip.legs[0]
      leg.geometry = cut
      leg.distanceKm = Math.round(lineLengthKm(cut) * 10) / 10
      leg.geometrySource = 'timetable'
      result.trip.distanceKm = Math.round(leg.distanceKm)
    }
  }
  return result
}
