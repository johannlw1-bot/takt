import { itineraryToTrip, transitLegs } from '../lib/itinerary'
import { zonedToUtcIso } from '../lib/timezone'
import { resolveTripShapes } from './shapes/resolveShape'
import { normalizeName, placeWords } from './stops/normalize'
import { resolveStop, searchStops } from './stops/searchStops'
import { transitousTimetable } from './timetable/transitousTimetable'

/**
 * The coverage matrix of docs/coverage.md: which source answers where, for stop search
 * (Transitous + Photon), timetable (Transitous) and route shape (timetable track, else road routing
 * for buses, else stops/arc). Run live by coverage.live.ts (records the responses) and offline by
 * coverage.node.test.ts (replays them). Uses the global fetch.
 */
export interface CoverageCase {
  name: string
  from: string
  to: string
  /** Local date and time at the origin. */
  date: string
  time: string
  /** The place the top hit must be ("Tokyo" accepts "TOKYO" or "Tokyo Station", not "Tokyo Disneyland"). */
  expectFrom: string
  expectTo: string
}

export interface CoverageRow {
  case: string
  search: { from: string[]; to: string[]; failed: string[] }
  fromOk: boolean
  toOk: boolean
  timetable: string | { connections: number; first: string; legs: string[]; pages: { earlier: boolean; later: boolean } }
  shape?: string[]
  shapeWithoutTrack?: string[]
}

const DATE = '2026-12-15'
export const COVERAGE_CASES: CoverageCase[] = [
  { name: 'Villach Hbf → Budapest-Keleti', from: 'Villach Hbf', to: 'Budapest Keleti', date: DATE, time: '07:00', expectFrom: 'Villach', expectTo: 'Budapest Keleti' },
  { name: 'Döbriach → Spittal (bus)', from: 'Döbriach Seezentrum', to: 'Spittal Millstättersee Bahnhof', date: DATE, time: '07:00', expectFrom: 'Döbriach Seezentrum', expectTo: 'Spittal Millstättersee' },
  { name: 'Wien U1', from: 'Stephansplatz', to: 'Kagran', date: DATE, time: '09:00', expectFrom: 'Stephansplatz', expectTo: 'Kagran' },
  { name: 'Tokyo → Kyoto (Shinkansen)', from: 'Tokyo Station', to: 'Kyoto Station', date: DATE, time: '09:00', expectFrom: 'Tokyo', expectTo: 'Kyoto' },
  { name: 'New York Penn → Washington Union', from: 'New York Penn Station', to: 'Washington Union Station', date: DATE, time: '08:00', expectFrom: 'New York Penn', expectTo: 'Washington Union' },
  { name: 'Lisboa Cais do Sodré → Cacilhas (ferry)', from: 'Cais do Sodré', to: 'Cacilhas', date: DATE, time: '09:00', expectFrom: 'Cais do Sodré', expectTo: 'Cacilhas' },
  { name: 'Bangkok BTS', from: 'Siam', to: 'Mo Chit', date: DATE, time: '09:00', expectFrom: 'Siam', expectTo: 'Mo Chit' },
  { name: 'Lima (bus)', from: 'Estación Central Lima', to: 'Naranjal', date: DATE, time: '09:00', expectFrom: 'Estación Central', expectTo: 'Naranjal' },
  { name: 'Cape Town', from: 'Cape Town Station', to: "Simon's Town", date: DATE, time: '09:00', expectFrom: 'Cape Town', expectTo: "Simon's Town" },
]

async function top(text: string) {
  const r = await searchStops(text, { language: 'de' })
  const stop = r.stops[0] ? await resolveStop(r.stops[0]) : undefined
  return { stop, failed: r.failed, options: r.stops.slice(0, 3).map((s) => `${s.name} (${s.city ?? '?'}, ${s.country ?? '?'}; ${s.sources.join('+')})`) }
}

/** Same place words (or, for names made only of generic words, the same name). */
const samePlace = (name: string, expected: string) =>
  placeWords(expected) ? placeWords(name) === placeWords(expected) : normalizeName(name) === normalizeName(expected)

const matches = (stop: { name: string; altNames?: string[] } | undefined, expected: string) =>
  !!stop && [stop.name, ...(stop.altNames ?? [])].some((n) => samePlace(n, expected))

/** One row of the matrix: search both ends, plan, and resolve the shape with and without the track. */
export async function runCoverageCase(c: CoverageCase): Promise<CoverageRow> {
  const from = await top(c.from)
  const to = await top(c.to)
  const row: CoverageRow = {
    case: c.name,
    search: { from: from.options, to: to.options, failed: [...from.failed, ...to.failed] },
    fromOk: matches(from.stop, c.expectFrom),
    toOk: matches(to.stop, c.expectTo),
    timetable: 'no stop',
  }
  if (!from.stop || !to.stop) return row

  const time = zonedToUtcIso(c.date, c.time, from.stop.tz)
  const plan = await transitousTimetable.plan({ from: from.stop, to: to.stop, time, arriveBy: false })
  if (plan.kind !== 'ok' || plan.itineraries.length === 0) {
    row.timetable = plan.kind === 'ok' ? 'no connection' : `outside window ${JSON.stringify(plan.window)}`
    return row
  }
  const it0 = plan.itineraries.find((i) => transitLegs(i).length > 0) ?? plan.itineraries[0]
  row.timetable = {
    connections: plan.itineraries.length,
    first: `${it0.startTime} → ${it0.endTime}`,
    legs: transitLegs(it0).map((l) => `${l.mode} ${l.displayName ?? l.routeShortName ?? ''} ${l.from.name} → ${l.to.name}`),
    pages: { earlier: !!plan.earlier, later: !!plan.later },
  }
  const { trip, stations } = itineraryToTrip(it0, [from.stop, to.stop])
  // As without a timetable track: what would the fallback chain give then?
  const bare = { ...trip, legs: trip.legs.map(({ geometry: _g, geometrySource: _s, ...leg }) => leg) }
  const index = new Map(stations.map((s) => [s.id, s]))
  const shaped = await resolveTripShapes(trip, index)
  const fallback = await resolveTripShapes(bare, index)
  row.shape = shaped.legs.map((l) => `${l.mode}: ${l.geometrySource} (${l.geometry?.length ?? 0} pts, ${l.stops?.length ?? 0} stops)`)
  row.shapeWithoutTrack = fallback.legs.map((l) => `${l.mode}: ${l.geometrySource}`)
  return row
}
