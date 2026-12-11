/**
 * Minimal client for the Transitous MOTIS 2 API (https://transitous.org/api/).
 * Usage policy: light on resources — responses are cached in memory, searches are user-triggered.
 * Attribution: link https://transitous.org/sources/ wherever results are shown.
 */
import { createClient } from '../providers/http'

const BASE = 'https://api.transitous.org/api'
export const TRANSITOUS_SOURCES_URL = 'https://transitous.org/sources/'

export interface MotisPlace {
  name: string
  stopId?: string
  parentId?: string
  lat: number
  lon: number
  tz?: string
  arrival?: string
  departure?: string
  scheduledArrival?: string
  scheduledDeparture?: string
  cancelled?: boolean
}

export interface MotisLeg {
  mode: string
  from: MotisPlace
  to: MotisPlace
  startTime: string
  endTime: string
  displayName?: string
  routeShortName?: string
  tripShortName?: string
  headsign?: string
  agencyName?: string
  tripId?: string
  legGeometry?: { points: string; precision: number }
  /** Stops between `from` and `to` (both excluded), with times. */
  intermediateStops?: MotisPlace[]
}

export interface MotisItinerary {
  startTime: string
  endTime: string
  duration: number
  transfers: number
  legs: MotisLeg[]
}

export interface MotisPlan {
  itineraries: MotisItinerary[]
  previousPageCursor?: string
  nextPageCursor?: string
}

export interface GeocodeMatch {
  type: string
  id: string
  name: string
  lat: number
  lon: number
  country?: string
  tz?: string
  modes?: string[]
  areas?: { name: string; adminLevel: number; default?: boolean }[]
}

// Cached, retried on failure; HttpError keeps the body (e.g. the timetable window).
const cachedGet = createClient({ service: 'Transitous' })

/** Search stops only; `near` biases the results toward the user. */
export function geocodeStops(text: string, language: string, signal?: AbortSignal, near?: { lat: number; lon: number }) {
  const params = new URLSearchParams({ text: text.trim(), type: 'STOP', language })
  if (near) params.set('place', `${near.lat.toFixed(3)},${near.lon.toFixed(3)}`)
  return cachedGet<GeocodeMatch[]>(`${BASE}/v1/geocode?${params}`, signal)
}

/** Stops near a point, closest first. */
export function reverseGeocodeStops(lat: number, lon: number, signal?: AbortSignal) {
  const params = new URLSearchParams({ place: `${lat.toFixed(5)},${lon.toFixed(5)}`, type: 'STOP' })
  return cachedGet<GeocodeMatch[]>(`${BASE}/v1/reverse-geocode?${params}`, signal)
}

export interface PlanQuery {
  fromId: string
  toId: string
  /** UTC ISO time to depart around. */
  time: string
  pageCursor?: string
  /** Only connections with at most this many changes. */
  maxTransfers?: number
  /** Seconds after `time` to search in (MOTIS default: 2 h). */
  searchWindow?: number
  /** `time` is the latest arrival instead of the earliest departure. */
  arriveBy?: boolean
}

/** Public transport connections between two stops, departing around `time`. */
export function planTrip({ fromId, toId, time, pageCursor, maxTransfers, searchWindow, arriveBy }: PlanQuery, signal?: AbortSignal) {
  const params = new URLSearchParams({
    fromPlace: fromId,
    toPlace: toId,
    time,
    numItineraries: '5',
    detailedTransfers: 'false',
    joinInterlinedLegs: 'true',
  })
  if (pageCursor) params.set('pageCursor', pageCursor)
  if (maxTransfers != null) params.set('maxTransfers', String(maxTransfers))
  if (searchWindow != null) params.set('searchWindow', String(searchWindow))
  if (arriveBy) params.set('arriveBy', 'true')
  return cachedGet<MotisPlan>(`${BASE}/v5/plan?${params}`, signal)
}

/**
 * How to name a place in a plan query: its Transitous stop id, or its coordinates for stops only
 * OpenStreetMap knows (MOTIS then walks to the nearest stop).
 */
export function placeParam(place: { id: string; lat: number; lon: number; transitousId?: string }): string {
  if (place.transitousId) return place.transitousId
  return place.id.startsWith('osm:') ? `${place.lat.toFixed(6)},${place.lon.toFixed(6)}` : place.id
}

/** One departure on a stop's board (MOTIS stoptimes). */
export interface MotisStopTime {
  place: MotisPlace
  mode: string
  realTime: boolean
  headsign?: string
  tripTo?: MotisPlace
  agencyName?: string
  tripId: string
  routeShortName?: string
  tripShortName?: string
  displayName?: string
  cancelled?: boolean
  tripCancelled?: boolean
}

/** Departures at a stop from `time` on (`n` of them). Not cached for long: boards change. */
export function stopTimes(stopId: string, time: string, n: number, signal?: AbortSignal) {
  const params = new URLSearchParams({ stopId, time, n: String(n) })
  return cachedGet<{ stopTimes: MotisStopTime[] }>(`${BASE}/v5/stoptimes?${params}`, signal)
}

/** A trip's whole course (one leg with every stop and the geometry). */
export function tripCourse(tripId: string, signal?: AbortSignal) {
  return cachedGet<MotisItinerary>(`${BASE}/v5/trip?${new URLSearchParams({ tripId })}`, signal)
}
