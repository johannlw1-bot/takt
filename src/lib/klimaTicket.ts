import type { Leg, Station, TransportMode, Trip } from '../types/transit'
import { legKm, realTrips } from './stats'

/** The user's KlimaTicket: what it cost and when it is valid (local dates, inclusive). */
export interface KlimaTicket {
  priceEur: number
  /** YYYY-MM-DD */
  from: string
  /** YYYY-MM-DD */
  to: string
}

/*
 * Estimated single fares, documented in docs/klimaticket.md. A rough standard-fare model, not a
 * tariff: rail and regional buses by distance (degressive), city rides a flat single ticket.
 */
export const CITY_FLAT_EUR = 3.2
export const CITY_MAX_KM = 20
export const NEAR_KM = 50
export const NEAR_EUR_PER_KM = 0.25
export const FAR_EUR_PER_KM = 0.17
export const MIN_FARE_EUR = 2.6

/** Modes the KlimaTicket Ö covers (cable cars and most ferries are not part of it). */
const COVERED: TransportMode[] = ['train', 'bus', 'tram', 'metro']
const CITY: TransportMode[] = ['tram', 'metro', 'bus']

/** Estimated single fare of one leg in euros; 0 if the KlimaTicket would not cover it. */
export function estimatedFareEur(mode: TransportMode, km: number): number {
  if (!COVERED.includes(mode) || km <= 0) return 0
  if (CITY.includes(mode) && km <= CITY_MAX_KM) return CITY_FLAT_EUR
  const fare = Math.min(km, NEAR_KM) * NEAR_EUR_PER_KM + Math.max(km - NEAR_KM, 0) * FAR_EUR_PER_KM
  return Math.max(fare, MIN_FARE_EUR)
}

/** Only rides inside Austria count: both ends known and in AT. */
const inAustria = (leg: Leg, stations: Map<string, Station>) =>
  [leg.fromId, leg.toId].every((id) => stations.get(id)?.country?.toUpperCase() === 'AT')

/** Local calendar day of a departure, in the trip's own time zone. */
function localDay(iso: string, tz?: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
  } catch {
    return iso.slice(0, 10)
  }
}

export interface KlimaTicketBalance {
  priceEur: number
  /** What the covered rides would have cost as single tickets (estimate). */
  valueEur: number
  /** valueEur − priceEur: positive means it paid off. */
  balanceEur: number
  rides: number
}

/** How the KlimaTicket compares with single tickets for the rides in its validity period. */
export function klimaTicketBalance(trips: Trip[], stations: Map<string, Station>, ticket: KlimaTicket): KlimaTicketBalance {
  let valueEur = 0
  let rides = 0
  for (const trip of realTrips(trips)) {
    const day = localDay(trip.departure, stations.get(trip.originId)?.tz)
    if (day < ticket.from || day > ticket.to) continue
    let counted = false
    for (const leg of trip.legs) {
      if (!inAustria(leg, stations)) continue
      const fare = estimatedFareEur(leg.mode, legKm(leg, trip, stations))
      if (fare > 0) {
        valueEur += fare
        counted = true
      }
    }
    if (counted) rides++
  }
  return { priceEur: ticket.priceEur, valueEur, balanceEur: valueEur - ticket.priceEur, rides }
}

/** A year of validity from `from` (the day before the same date next year). */
export function oneYearFrom(from: string): string {
  const d = new Date(`${from}T12:00:00Z`)
  d.setUTCFullYear(d.getUTCFullYear() + 1)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}
