import type { Station, Trip } from '../types/transit'
import { realTrips } from './stats'

export interface CountryCount {
  /** ISO code, upper case ("AT"). */
  code: string
  /** Trips that got on, off or changed there (each trip once per country). */
  trips: number
}

/** The countries you got on, off or changed in, most trips first (then by code). */
export function countryCounts(trips: Trip[], stations: Map<string, Station>): CountryCount[] {
  const counts = new Map<string, number>()
  for (const trip of realTrips(trips)) {
    const here = new Set<string>()
    for (const leg of trip.legs) {
      for (const id of [leg.fromId, leg.toId]) {
        const country = stations.get(id)?.country
        if (country) here.add(country.toUpperCase())
      }
    }
    for (const code of here) counts.set(code, (counts.get(code) ?? 0) + 1)
  }
  return [...counts].map(([code, n]) => ({ code, trips: n })).sort((a, b) => b.trips - a.trips || a.code.localeCompare(b.code))
}
