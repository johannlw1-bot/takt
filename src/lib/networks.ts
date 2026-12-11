import { NETWORKS, type Network } from '../data/networks'
import type { Leg, Station, Trip } from '../types/transit'
import { realTrips } from './stats'

/** Words timetables put before a line number: "STR 49", "Tram 49", "Linie 5" → "49", "5". */
const PREFIX = /^(STR|TRAM|STRASSENBAHN|STRAßENBAHN|LINIE|LINE|BUS)(?=[A-Z0-9])/

/** The bare line code: "U 6" → "U6", "STR 49" → "49", "s2" → "S2". */
export function lineCode(line?: string): string | undefined {
  const code = line?.replace(/\s+/g, '').toUpperCase().replace(PREFIX, '')
  return code || undefined
}

const inBox = ([w, s, e, n]: Network['bbox'], st?: Station) => !!st && st.lon >= w && st.lon <= e && st.lat >= s && st.lat <= n

/** The network line a leg counts for, if any. */
export function networkLine(network: Network, leg: Leg, stations: Map<string, Station>): string | undefined {
  if (!network.modes.includes(leg.mode)) return undefined
  const code = lineCode(leg.line)
  if (!code || !network.lines.includes(code)) return undefined
  return inBox(network.bbox, stations.get(leg.fromId)) || inBox(network.bbox, stations.get(leg.toId)) ? code : undefined
}

export interface NetworkProgress {
  network: Network
  /** Ridden lines with the departure of the first ride on each. */
  ridden: Map<string, string>
}

/** Every network with the lines ridden so far; networks you've started come first. */
export function networkProgress(trips: Trip[], stations: Map<string, Station>, networks: Network[] = NETWORKS): NetworkProgress[] {
  const sorted = realTrips(trips).sort((a, b) => a.departure.localeCompare(b.departure))
  const progress = networks.map((network) => {
    const ridden = new Map<string, string>()
    for (const trip of sorted) {
      for (const leg of trip.legs) {
        const code = networkLine(network, leg, stations)
        if (code && !ridden.has(code)) ridden.set(code, leg.departure)
      }
    }
    return { network, ridden }
  })
  // Started networks first (most complete first), the rest in their given order.
  const share = (p: NetworkProgress) => p.ridden.size / p.network.lines.length
  return progress
    .map((p, index) => ({ p, index }))
    .sort((a, b) => Number(b.p.ridden.size > 0) - Number(a.p.ridden.size > 0) || (a.p.ridden.size > 0 ? share(b.p) - share(a.p) : 0) || a.index - b.index)
    .map(({ p }) => p)
}
