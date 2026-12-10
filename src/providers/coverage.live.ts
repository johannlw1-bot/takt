import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { itineraryToTrip, transitLegs } from '../lib/itinerary'
import { zonedToUtcIso } from '../lib/timezone'
import { resolveTripShapes } from './shapes/resolveShape'
import { resolveStop, searchStops } from './stops/searchStops'
import { transitousTimetable } from './timetable/transitousTimetable'
import type { StopCandidate } from './types'

/**
 * The coverage matrix of docs/coverage.md, against the real services: stop search (Transitous +
 * Photon), timetable (Transitous) and route shape (timetable track, else FOSSGIS road routing for
 * buses, else stops/arc). Writes the findings to coverage-live.json (git-ignored).
 * Polite on purpose: one case after the other, generic User-Agent, nothing personal sent.
 */
const realFetch = globalThis.fetch
globalThis.fetch = (input, init) => realFetch(input, { ...init, headers: { ...init?.headers, 'User-Agent': 'takt (coverage test)' } })

interface Case {
  name: string
  from: string
  to: string
  /** Local date and time at the origin. */
  date: string
  time: string
  /** Words the top hit's name must contain (normalised, lower case). */
  expectFrom: string
  expectTo: string
}

const DATE = '2026-12-15'
const CASES: Case[] = [
  { name: 'Villach Hbf → Budapest-Keleti', from: 'Villach Hbf', to: 'Budapest Keleti', date: DATE, time: '07:00', expectFrom: 'villach', expectTo: 'keleti' },
  { name: 'Döbriach → Spittal (bus)', from: 'Döbriach Seezentrum', to: 'Spittal Millstättersee Bahnhof', date: DATE, time: '07:00', expectFrom: 'döbriach', expectTo: 'spittal' },
  { name: 'Wien U1', from: 'Stephansplatz', to: 'Kagran', date: DATE, time: '09:00', expectFrom: 'stephansplatz', expectTo: 'kagran' },
  { name: 'Tokyo → Kyoto (Shinkansen)', from: 'Tokyo Station', to: 'Kyoto Station', date: DATE, time: '09:00', expectFrom: 'tokyo', expectTo: 'kyoto' },
  { name: 'New York Penn → Washington Union', from: 'New York Penn Station', to: 'Washington Union Station', date: DATE, time: '08:00', expectFrom: 'penn', expectTo: 'union' },
  { name: 'Lisboa Cais do Sodré → Cacilhas (ferry)', from: 'Cais do Sodré', to: 'Cacilhas', date: DATE, time: '09:00', expectFrom: 'cais', expectTo: 'cacilhas' },
  { name: 'Bangkok BTS', from: 'Siam', to: 'Mo Chit', date: DATE, time: '09:00', expectFrom: 'siam', expectTo: 'mo chit' },
  { name: 'Lima (bus)', from: 'Estación Central Lima', to: 'Naranjal', date: DATE, time: '09:00', expectFrom: 'central', expectTo: 'naranjal' },
  { name: 'Cape Town', from: 'Cape Town Station', to: "Simon's Town", date: DATE, time: '09:00', expectFrom: 'cape town', expectTo: 'simon' },
]

const plain = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
const findings: Record<string, unknown>[] = []

async function top(text: string): Promise<{ stop?: StopCandidate; failed: string[]; options: string[] }> {
  const r = await searchStops(text, { language: 'de' })
  const stop = r.stops[0] ? await resolveStop(r.stops[0]) : undefined
  return { stop, failed: r.failed, options: r.stops.slice(0, 3).map((s) => `${s.name} (${s.city ?? '?'}, ${s.country ?? '?'}; ${s.sources.join('+')})`) }
}

describe('coverage (live)', () => {
  for (const c of CASES) {
    it(c.name, async () => {
      const row: Record<string, unknown> = { case: c.name }
      findings.push(row)
      const from = await top(c.from)
      const to = await top(c.to)
      row.search = { from: from.options, to: to.options, failed: [...from.failed, ...to.failed] }
      expect(from.stop, `no stop for "${c.from}"`).toBeDefined()
      expect(to.stop, `no stop for "${c.to}"`).toBeDefined()
      row.fromOk = plain(from.stop!.name).includes(plain(c.expectFrom)) || (from.stop!.altNames ?? []).some((n) => plain(n).includes(plain(c.expectFrom)))
      row.toOk = plain(to.stop!.name).includes(plain(c.expectTo)) || (to.stop!.altNames ?? []).some((n) => plain(n).includes(plain(c.expectTo)))

      const time = zonedToUtcIso(c.date, c.time, from.stop!.tz)
      const plan = await transitousTimetable.plan({ from: from.stop!, to: to.stop!, time, arriveBy: false })
      if (plan.kind !== 'ok' || plan.itineraries.length === 0) {
        row.timetable = plan.kind === 'ok' ? 'no connection' : `outside window ${JSON.stringify(plan.window)}`
        return
      }
      const it0 = plan.itineraries.find((i) => transitLegs(i).length > 0) ?? plan.itineraries[0]
      const legs = transitLegs(it0)
      row.timetable = {
        connections: plan.itineraries.length,
        first: `${it0.startTime} → ${it0.endTime}`,
        legs: legs.map((l) => `${l.mode} ${l.displayName ?? l.routeShortName ?? ''} ${l.from.name} → ${l.to.name}`),
        pages: { earlier: !!plan.earlier, later: !!plan.later },
      }
      const { trip, stations } = itineraryToTrip(it0, [from.stop!, to.stop!])
      // As without a timetable track: what would the chain give then?
      const bare = { ...trip, legs: trip.legs.map(({ geometry: _g, geometrySource: _s, ...leg }) => leg) }
      const index = new Map(stations.map((s) => [s.id, s]))
      const shaped = await resolveTripShapes(trip, index)
      const fallback = await resolveTripShapes(bare, index)
      row.shape = shaped.legs.map((l) => `${l.mode}: ${l.geometrySource} (${l.geometry?.length ?? 0} pts, ${l.stops?.length ?? 0} stops)`)
      row.shapeWithoutTrack = fallback.legs.map((l) => `${l.mode}: ${l.geometrySource}`)
    })
  }

  it('writes the findings', () => {
    writeFileSync('coverage-live.json', JSON.stringify(findings, null, 2))
  })
})
