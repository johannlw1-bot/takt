import type { TranslationKey } from '../i18n/en'
import { haversineKm } from './geo'
import { EARTH_CIRCUMFERENCE_KM } from './stats'

/**
 * A distance in words people can picture: "about Vienna → Venice" instead of "0.02× around the
 * Earth". Reference routes are straight lines between city centers, all starting in Vienna.
 */
type Place = { key: TranslationKey; lon: number; lat: number }

const VIENNA: Place = { key: 'place.vienna', lon: 16.3738, lat: 48.2082 }
const DESTINATIONS: Place[] = [
  { key: 'place.stPoelten', lon: 15.6256, lat: 48.2047 },
  { key: 'place.linz', lon: 14.2858, lat: 48.3069 },
  { key: 'place.salzburg', lon: 13.055, lat: 47.8095 },
  { key: 'place.venice', lon: 12.3155, lat: 45.4408 },
  { key: 'place.zurich', lon: 8.5417, lat: 47.3769 },
  { key: 'place.rome', lon: 12.4964, lat: 41.9028 },
  { key: 'place.paris', lon: 2.3522, lat: 48.8566 },
  { key: 'place.london', lon: -0.1276, lat: 51.5072 },
  { key: 'place.lisbon', lon: -9.1393, lat: 38.7223 },
  { key: 'place.newYork', lon: -74.006, lat: 40.7128 },
  { key: 'place.tokyo', lon: 139.6503, lat: 35.6762 },
  { key: 'place.sydney', lon: 151.2093, lat: -33.8688 },
]

/** Vienna's Ringstraße, for very short distances ("3× around the Ringstraße"). */
export const RING_KM = 5.3

/** From this distance on, laps around the Earth say more than a route. */
const LAPS_FROM_KM = EARTH_CIRCUMFERENCE_KM / 2

export type Comparison =
  | { kind: 'none' }
  | { kind: 'ring'; times: number }
  | { kind: 'route'; from: TranslationKey; to: TranslationKey; km: number }
  | { kind: 'laps'; laps: number }

export function compareDistance(km: number): Comparison {
  if (km <= 0) return { kind: 'none' }
  if (km >= LAPS_FROM_KM) return { kind: 'laps', laps: km / EARTH_CIRCUMFERENCE_KM }
  const routes = DESTINATIONS.map((d) => ({ to: d.key, km: haversineKm([VIENNA.lon, VIENNA.lat], [d.lon, d.lat]) }))
  // Short distances: laps of the Ring, as long as no route is a closer match.
  if (km < routes[0].km * 0.6) return { kind: 'ring', times: Math.max(1, Math.round(km / RING_KM)) }
  // The route whose length is closest on a log scale ("about").
  const best = routes.reduce((a, b) => (Math.abs(Math.log(b.km / km)) < Math.abs(Math.log(a.km / km)) ? b : a))
  return { kind: 'route', from: VIENNA.key, to: best.to, km: best.km }
}
