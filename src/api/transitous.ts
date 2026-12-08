/**
 * Minimal client for the Transitous MOTIS 2 API (https://transitous.org/api/).
 * Usage policy: light on resources — responses are cached in memory, searches are user-triggered.
 * Attribution: link https://transitous.org/sources/ wherever results are shown.
 */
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

const MAX_CACHE = 100
const cache = new Map<string, Promise<unknown>>()

/** GET with an in-memory cache. Failed requests are evicted so they can be retried. */
function cachedGet<T>(url: string, signal?: AbortSignal): Promise<T> {
  const hit = cache.get(url)
  if (hit) return hit as Promise<T>

  const request = fetch(url, { signal }).then((res) => {
    if (!res.ok) throw new Error(`Transitous ${res.status}`)
    return res.json() as Promise<T>
  })
  request.catch(() => cache.delete(url))
  cache.set(url, request)
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value!)
  return request
}

/** Search stops only. */
export function geocodeStops(text: string, language: string, signal?: AbortSignal) {
  const params = new URLSearchParams({ text: text.trim(), type: 'STOP', language })
  return cachedGet<GeocodeMatch[]>(`${BASE}/v1/geocode?${params}`, signal)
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
}

/** Public transport connections between two stops, departing around `time`. */
export function planTrip({ fromId, toId, time, pageCursor, maxTransfers, searchWindow }: PlanQuery, signal?: AbortSignal) {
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
  return cachedGet<MotisPlan>(`${BASE}/v5/plan?${params}`, signal)
}

/** City / locality of a geocode match (the area MOTIS marks as default). */
export function matchCity(match: GeocodeMatch): string | undefined {
  return match.areas?.find((a) => a.default)?.name
}
