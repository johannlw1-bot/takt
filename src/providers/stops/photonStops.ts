import { createClient } from '../http'
import type { StopCandidate, StopKind, StopSearchProvider } from '../types'
import { textMatch } from './normalize'

/**
 * OpenStreetMap stops via Photon (photon.komoot.io). Fair use of the public instance: requests
 * only while typing (debounced by the caller), cached, few results. Attribution: "Photon",
 * "© OpenStreetMap contributors" wherever results are shown.
 */
const BASE = 'https://photon.komoot.io/api/'
export const PHOTON_URL = 'https://photon.komoot.io/'
const get = createClient({ service: 'Photon' })

/** Only places you board something: stations, halts, stops, ferry terminals, cable car stations. */
const TAGS = [
  'railway:station',
  'railway:halt',
  'railway:tram_stop',
  'public_transport:station',
  'highway:bus_stop',
  'amenity:bus_station',
  'amenity:ferry_terminal',
  'aerialway:station',
]
const LIMIT = 8
/** Photon translates names for these; everything else gets the local name. */
const LANGUAGES = ['de', 'en', 'fr']

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: {
    osm_type: string
    osm_id: number
    osm_key: string
    osm_value: string
    name?: string
    city?: string
    district?: string
    county?: string
    state?: string
    countrycode?: string
  }
}

export function photonKind(key: string, value: string): StopKind {
  if (key === 'highway' || value === 'tram_stop') return 'stop'
  return 'station'
}

export function fromPhotonFeature(f: PhotonFeature, index: number, count: number): StopCandidate | null {
  const p = f.properties
  if (!p.name) return null
  const [lon, lat] = f.geometry.coordinates
  return {
    id: `osm:${p.osm_type}${p.osm_id}`,
    name: p.name,
    lat,
    lon,
    city: p.city ?? p.district ?? p.county ?? p.state,
    country: p.countrycode?.toUpperCase(),
    kind: photonKind(p.osm_key, p.osm_value),
    sources: ['osm'],
    relevance: count > 1 ? 1 - (0.5 * index) / (count - 1) : 1,
  }
}

function query(text: string, lang: string, near: { lat: number; lon: number } | undefined, signal?: AbortSignal) {
  const params = new URLSearchParams({ q: text.trim(), limit: String(LIMIT), lang })
  for (const tag of TAGS) params.append('osm_tag', tag)
  if (near) {
    params.set('lat', near.lat.toFixed(3))
    params.set('lon', near.lon.toFixed(3))
  }
  return get<{ features: PhotonFeature[] }>(`${BASE}?${params}`, signal)
}

const WEAK = 0.6

export const photonStops: StopSearchProvider = {
  source: 'osm',
  async search(text, { language, near }, signal) {
    const lang = LANGUAGES.includes(language) ? language : 'default'
    const data = await query(text, lang, near, signal)
    const n = data.features.length
    const stops = data.features.map((f, i) => fromPhotonFeature(f, i, n)).filter((s): s is StopCandidate => s !== null)
    // Found through another language's name (e.g. "Siam" → "สยาม"): ask once in English to show it.
    if (lang !== 'en' && stops.some((s) => textMatch(text, s.name) < WEAK)) {
      const english = await query(text, 'en', near, signal).catch(() => null)
      const names = new Map(english?.features.map((f) => [`osm:${f.properties.osm_type}${f.properties.osm_id}`, f.properties.name]))
      for (const s of stops) {
        const en = names.get(s.id)
        if (en && en !== s.name) s.altNames = [en]
      }
    }
    return stops
  },
}
