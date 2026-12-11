import type { Leg, Station, TransportMode, Trip } from '../types/transit'
import { co2CarKg, co2EmittedKg as co2EmittedKg_, co2SavedKg } from './co2'
import { haversineKm } from './geo'

/**
 * Passport statistics. Pure functions over the trips and stations stored in IndexedDB, so they
 * work offline. Kilometers, time, stations and lines are counted per leg, so a trip with a train
 * and a bus leg adds to both categories.
 */

/** Equatorial circumference of the Earth, for "x times around the Earth". */
export const EARTH_CIRCUMFERENCE_KM = 40_075

export type StationIndex = Map<string, Station>

/** Demo trips never count. */
export function realTrips(trips: Trip[]): Trip[] {
  return trips.filter((t) => t.source !== 'demo')
}

// ---------------------------------------------------------------------------------------------
// Time periods

const yearFormats = new Map<string, Intl.DateTimeFormat>()

/** Calendar year of the departure, in the origin station's time zone (a New Year's Eve trip counts where it starts). */
export function tripYear(trip: Trip, stations: StationIndex): number {
  const tz = stations.get(trip.originId)?.tz
  if (!tz) return Number(trip.departure.slice(0, 4))
  let format = yearFormats.get(tz)
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: tz })
    yearFormats.set(tz, format)
  }
  return Number(format.format(new Date(trip.departure)))
}

/** Years that have at least one trip, newest first. */
export function tripYears(trips: Trip[], stations: StationIndex): number[] {
  return [...new Set(trips.map((t) => tripYear(t, stations)))].sort((a, b) => b - a)
}

/** 'all' or a calendar year. */
export type Period = 'all' | number

export function filterByPeriod(trips: Trip[], stations: StationIndex, period: Period): Trip[] {
  return period === 'all' ? trips : trips.filter((t) => tripYear(t, stations) === period)
}

// ---------------------------------------------------------------------------------------------
// Per-leg measures

/** Leg distance: measured track length, else the trip's distance (single-leg trips), else straight line. */
export function legKm(leg: Leg, trip: Trip, stations: StationIndex): number {
  if (leg.distanceKm != null) return leg.distanceKm
  if (trip.legs.length === 1 && trip.distanceKm != null) return trip.distanceKm
  const a = stations.get(leg.fromId)
  const b = stations.get(leg.toId)
  return a && b ? haversineKm([a.lon, a.lat], [b.lon, b.lat]) : 0
}

/** Minutes on board (0 when the arrival is unknown). */
export function legMinutes(leg: Leg, trip: Trip): number {
  const arrival = leg.arrival ?? (trip.legs.length === 1 ? trip.arrival : undefined)
  if (!arrival) return 0
  const minutes = (Date.parse(arrival) - Date.parse(leg.departure)) / 60_000
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 0
}

/** A trip seen through a filter: only the legs that count (all of them, or one category's). */
export interface Ride {
  trip: Trip
  legs: Leg[]
  km: number
  minutes: number
  /** Estimated CO₂ (kg) saved compared with a car. */
  co2Kg: number
  /** Estimated CO₂ (kg) of the ride itself, and of the same distance by car. */
  co2EmittedKg: number
  co2CarKg: number
}

/** Trips reduced to the legs of `mode` (or all legs); trips without such legs are dropped. */
export function toRides(trips: Trip[], stations: StationIndex, mode?: TransportMode): Ride[] {
  const rides: Ride[] = []
  for (const trip of trips) {
    const legs = mode ? trip.legs.filter((l) => l.mode === mode) : trip.legs
    if (!legs.length) continue
    const km = legs.reduce((sum, l) => sum + legKm(l, trip, stations), 0)
    const minutes = legs.reduce((sum, l) => sum + legMinutes(l, trip), 0)
    const legKms = legs.map((l) => [l, legKm(l, trip, stations)] as const)
    const co2Kg = legKms.reduce((sum, [l, k]) => sum + co2SavedKg(l.mode, k), 0)
    const co2EmittedKg = legKms.reduce((sum, [l, k]) => sum + co2EmittedKg_(l.mode, k), 0)
    rides.push({ trip, legs, km, minutes, co2Kg, co2EmittedKg, co2CarKg: co2CarKg(km) })
  }
  return rides
}

// ---------------------------------------------------------------------------------------------
// Aggregates

export interface Summary {
  trips: number
  km: number
  /** km / Earth's circumference. */
  earthLaps: number
  minutes: number
  stations: number
  countries: number
  lines: number
  co2Kg: number
  co2EmittedKg: number
  co2CarKg: number
}

export interface CategoryTotal {
  mode: TransportMode
  trips: number
  km: number
}

export interface RouteTotal {
  /** Station ids, in the direction first travelled. */
  fromId: string
  toId: string
  count: number
}

export interface StationTotal {
  station: Station
  visits: number
}

export interface LineTotal {
  mode: TransportMode
  line: string
  count: number
  km: number
}

export interface Stats {
  summary: Summary
  /** Categories with at least one trip, most kilometers first. */
  categories: CategoryTotal[]
  longest?: Ride
  topRoute?: RouteTotal
  topStation?: StationTotal
  /** Up to five lines, most ridden first. */
  topLines: LineTotal[]
  /** Trips per weekday, Monday first (station-local departure day). */
  weekdays: number[]
  /** Newest first. */
  rides: Ride[]
}

const lineKey = (leg: Leg) => `${leg.mode}|${leg.line!.trim()}`
const stationIdsOf = (legs: Leg[]) => new Set(legs.flatMap((l) => [l.fromId, l.toId]))

export function summarize(rides: Ride[], stations: StationIndex): Summary {
  const stationIds = new Set<string>()
  const countries = new Set<string>()
  const lines = new Set<string>()
  let km = 0
  let minutes = 0
  let co2Kg = 0
  let co2Emitted = 0
  let co2Car = 0
  for (const ride of rides) {
    km += ride.km
    minutes += ride.minutes
    co2Kg += ride.co2Kg
    co2Emitted += ride.co2EmittedKg
    co2Car += ride.co2CarKg
    for (const id of stationIdsOf(ride.legs)) {
      stationIds.add(id)
      const country = stations.get(id)?.country
      if (country) countries.add(country.toUpperCase())
    }
    for (const leg of ride.legs) if (leg.line?.trim()) lines.add(lineKey(leg))
  }
  return {
    trips: rides.length,
    km,
    earthLaps: km / EARTH_CIRCUMFERENCE_KM,
    minutes,
    stations: stationIds.size,
    countries: countries.size,
    lines: lines.size,
    co2Kg,
    co2EmittedKg: co2Emitted,
    co2CarKg: co2Car,
  }
}

export function categoryTotals(trips: Trip[], stations: StationIndex): CategoryTotal[] {
  const totals = new Map<TransportMode, CategoryTotal>()
  for (const trip of trips) {
    const seen = new Set<TransportMode>()
    for (const leg of trip.legs) {
      const total = totals.get(leg.mode) ?? { mode: leg.mode, trips: 0, km: 0 }
      total.km += legKm(leg, trip, stations)
      if (!seen.has(leg.mode)) total.trips++
      seen.add(leg.mode)
      totals.set(leg.mode, total)
    }
  }
  return [...totals.values()].sort((a, b) => b.km - a.km || b.trips - a.trips)
}

function topRoute(rides: Ride[]): RouteTotal | undefined {
  const routes = new Map<string, RouteTotal>()
  for (const { legs } of rides) {
    const fromId = legs[0].fromId
    const toId = legs[legs.length - 1].toId
    if (fromId === toId) continue
    // A → B and B → A are the same route.
    const key = [fromId, toId].sort().join('|')
    const route = routes.get(key) ?? { fromId, toId, count: 0 }
    route.count++
    routes.set(key, route)
  }
  return maxBy([...routes.values()], (r) => r.count)
}

function topStation(rides: Ride[], stations: StationIndex): StationTotal | undefined {
  const visits = new Map<string, number>()
  for (const { legs } of rides) for (const id of stationIdsOf(legs)) visits.set(id, (visits.get(id) ?? 0) + 1)
  const best = maxBy([...visits].filter(([id]) => stations.has(id)), ([, n]) => n)
  return best && { station: stations.get(best[0])!, visits: best[1] }
}

function topLines(rides: Ride[], stations: StationIndex, limit = 5): LineTotal[] {
  const lines = new Map<string, LineTotal>()
  for (const { trip, legs } of rides) {
    for (const leg of legs) {
      if (!leg.line?.trim()) continue
      const key = lineKey(leg)
      const line = lines.get(key) ?? { mode: leg.mode, line: leg.line.trim(), count: 0, km: 0 }
      line.count++
      line.km += legKm(leg, trip, stations)
      lines.set(key, line)
    }
  }
  return [...lines.values()].sort((a, b) => b.count - a.count || b.km - a.km).slice(0, limit)
}

const weekdayFormats = new Map<string, Intl.DateTimeFormat>()
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** 0 = Monday … 6 = Sunday, in the station's time zone (UTC without one). */
export function localWeekday(iso: string, tz = 'UTC'): number {
  let format = weekdayFormats.get(tz)
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: tz })
    weekdayFormats.set(tz, format)
  }
  return WEEKDAYS.indexOf(format.format(new Date(iso)))
}

function weekdays(rides: Ride[], stations: StationIndex): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (const { legs } of rides) {
    const day = localWeekday(legs[0].departure, stations.get(legs[0].fromId)?.tz)
    if (day >= 0) counts[day]++
  }
  return counts
}

function maxBy<T>(items: T[], score: (item: T) => number): T | undefined {
  let best: T | undefined
  for (const item of items) if (best === undefined || score(item) > score(best)) best = item
  return best
}

/** Everything the passport shows, for all real trips or one category. */
export function computeStats(trips: Trip[], stations: StationIndex, mode?: TransportMode): Stats {
  const rides = toRides(trips, stations, mode).sort((a, b) => b.trip.departure.localeCompare(a.trip.departure))
  return {
    summary: summarize(rides, stations),
    categories: categoryTotals(mode ? rides.map((r) => ({ ...r.trip, legs: r.legs })) : trips, stations),
    longest: maxBy(rides, (r) => r.km),
    topRoute: topRoute(rides),
    topStation: topStation(rides, stations),
    topLines: topLines(rides, stations),
    weekdays: weekdays(rides, stations),
    rides,
  }
}
