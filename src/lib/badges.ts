import { VIENNA_UBAHN_LINES } from '../data/viennaUbahn'
import { TRANSPORT_MODES, type Leg, type Station, type Trip } from '../types/transit'
import { AUSTRIAN_STATES, austrianStateAt } from './austria'
import { legKm, realTrips } from './stats'
import { stopsOf } from './stops'

/**
 * Badges, computed offline from the stored trips. Trips are walked in travel order, so every badge
 * knows the trip that earned it (its date). Locked badges with a goal report their progress.
 */

export const BADGE_IDS = [
  'first-trip',
  'km-1000',
  'km-3000',
  'km-10000',
  'night-train',
  'summit',
  'border-crosser',
  'all-modes',
  'states',
  'vienna-ubahn',
] as const
export type BadgeId = (typeof BADGE_IDS)[number]

export interface BadgeStatus {
  id: BadgeId
  /** ISO time the badge was earned (arrival of the trip that earned it); missing while locked. */
  earnedAt?: string
  /** Progress toward the goal, for badges that count something. */
  progress?: { current: number; total: number }
  /** What was collected: Austrian states or U-Bahn lines (drawn on the badge). */
  collected?: string[]
}

const KM_GOALS = { 'km-1000': 1000, 'km-3000': 3000, 'km-10000': 10_000 } as const
const COUNTRY_GOAL = 4
const NIGHT_FROM_HOUR = 21

const dayFormat = new Map<string, Intl.DateTimeFormat>()
/** "2026-12-08" and the hour, in the given time zone. */
function localDayHour(iso: string, tz = 'UTC'): { day: string; hour: number } {
  let f = dayFormat.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    dayFormat.set(tz, f)
  }
  const parts = Object.fromEntries(f.formatToParts(new Date(iso)).map((p) => [p.type, p.value]))
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

/** A train leaving at 21:00 or later and arriving on a later (local) day. */
export function isNightTrain(leg: Leg, trip: Trip, stations: Map<string, Station>): boolean {
  const arrival = leg.arrival ?? (trip.legs.length === 1 ? trip.arrival : undefined)
  if (leg.mode !== 'train' || !arrival) return false
  const dep = localDayHour(leg.departure, stations.get(leg.fromId)?.tz ?? leg.stops?.[0]?.tz)
  const arr = localDayHour(arrival, stations.get(leg.toId)?.tz ?? leg.stops?.at(-1)?.tz)
  return dep.hour >= NIGHT_FROM_HOUR && arr.day > dep.day
}

/** "U 6", "u6" → "U6". */
const normalizeLine = (line?: string) => line?.replace(/\s+/g, '').toUpperCase()

export function computeBadges(trips: Trip[], stations: Map<string, Station>): BadgeStatus[] {
  const earned = new Map<BadgeId, string>()
  const earn = (id: BadgeId, at: string) => {
    if (!earned.has(id)) earned.set(id, at)
  }
  const stateOf = new Map<string, string | null>()
  const lookupState = (id: string, lon: number, lat: number) => {
    if (!stateOf.has(id)) stateOf.set(id, austrianStateAt(lon, lat))
    return stateOf.get(id)!
  }

  let km = 0
  const countries = new Set<string>()
  const modes = new Set<string>()
  const states = new Set<string>()
  const ubahn = new Set<string>()
  const sorted = realTrips(trips).sort((a, b) => a.departure.localeCompare(b.departure))

  for (const trip of sorted) {
    const at = trip.arrival ?? trip.departure
    earn('first-trip', at)
    for (const leg of trip.legs) {
      km += legKm(leg, trip, stations)
      modes.add(leg.mode)
      if (leg.mode === 'cable-car') earn('summit', at)
      if (isNightTrain(leg, trip, stations)) earn('night-train', at)
      for (const id of [leg.fromId, leg.toId]) {
        const country = stations.get(id)?.country
        if (country) countries.add(country.toUpperCase())
      }
      // Every stop the leg passes counts for the states (not only where you got on and off).
      for (const stop of stopsOf(leg, stations)) {
        const state = lookupState(stop.id, stop.lon, stop.lat)
        if (state) states.add(state)
      }
      const line = normalizeLine(leg.line)
      const from = stations.get(leg.fromId)
      const inVienna = from && lookupState(from.id, from.lon, from.lat) === 'Wien'
      if (leg.mode === 'metro' && inVienna && line && (VIENNA_UBAHN_LINES as readonly string[]).includes(line)) ubahn.add(line)
    }
    for (const [id, goal] of Object.entries(KM_GOALS) as [BadgeId, number][]) if (km >= goal) earn(id, at)
    if (countries.size >= COUNTRY_GOAL) earn('border-crosser', at)
    if (modes.size >= TRANSPORT_MODES.length) earn('all-modes', at)
    if (states.size >= AUSTRIAN_STATES.length) earn('states', at)
    if (ubahn.size >= VIENNA_UBAHN_LINES.length) earn('vienna-ubahn', at)
  }

  const progress = (current: number, total: number) => ({ current: Math.min(current, total), total })
  const extra: Partial<Record<BadgeId, Omit<BadgeStatus, 'id'>>> = {
    'km-1000': { progress: progress(Math.floor(km), 1000) },
    'km-3000': { progress: progress(Math.floor(km), 3000) },
    'km-10000': { progress: progress(Math.floor(km), 10_000) },
    'border-crosser': { progress: progress(countries.size, COUNTRY_GOAL) },
    'all-modes': { progress: progress(modes.size, TRANSPORT_MODES.length) },
    states: { progress: progress(states.size, AUSTRIAN_STATES.length), collected: [...states] },
    'vienna-ubahn': { progress: progress(ubahn.size, VIENNA_UBAHN_LINES.length), collected: [...ubahn] },
  }
  return BADGE_IDS.map((id) => ({ id, earnedAt: earned.get(id), ...extra[id] }))
}

/** Badges earned in `after` that were not yet earned in `before`. */
export function newlyEarned(before: BadgeStatus[], after: BadgeStatus[]): BadgeStatus[] {
  const had = new Set(before.filter((b) => b.earnedAt).map((b) => b.id))
  return after.filter((b) => b.earnedAt && !had.has(b.id))
}
