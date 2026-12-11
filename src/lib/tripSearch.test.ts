import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { searchTrips } from './tripSearch'

const st = (id: string, name: string): [string, Station] => [id, { id, name, lat: 0, lon: 0 } as Station]
const stations = new Map([st('vil', 'Villach Hbf'), st('kla', 'Klagenfurt am Wörthersee'), st('wien', 'Wien Hbf')])
const trip = (from: string, to: string, extra: Partial<Trip> = {}, stops: string[] = []) =>
  ({
    originId: from,
    destinationId: to,
    departure: '2026-01-01T00:00:00Z',
    legs: [{ fromId: from, toId: to, line: extra.line, stops: stops.map((name) => ({ id: name, name, lat: 0, lon: 0 })) }],
    ...extra,
  }) as unknown as Trip

describe('searchTrips', () => {
  const a = trip('vil', 'kla', { line: 'S1' })
  const b = trip('vil', 'wien', { line: 'RJX 638', note: 'Nebel im Semmering' }, ['Bruck/Mur'])
  const trips = [a, b]

  it('finds by station without accents, line, stop on the way and note', () => {
    expect(searchTrips(trips, stations, 'worthersee')).toEqual([a])
    expect(searchTrips(trips, stations, 'rjx')).toEqual([b])
    expect(searchTrips(trips, stations, 'bruck')).toEqual([b])
    expect(searchTrips(trips, stations, 'nebel')).toEqual([b])
  })

  it('finds by kind of transport, month (also Austrian) and year', () => {
    const bus = trip('vil', 'kla', { mode: 'bus', departure: '2025-03-10T08:00:00Z' } as Partial<Trip>)
    const list = [a, b, bus]
    expect(searchTrips(list, stations, 'bus')).toEqual([bus])
    expect(searchTrips(list, stations, 'märz')).toEqual([bus])
    expect(searchTrips(list, stations, 'jänner')).toEqual([a, b])
    expect(searchTrips(list, stations, 'march 2025')).toEqual([bus])
    expect(searchTrips(list, stations, '2026')).toEqual([a, b])
    // 10 March 2025 was a Monday.
    expect(searchTrips(list, stations, 'montag')).toEqual([bus])
    expect(searchTrips(list, stations, 'monday bus')).toEqual([bus])
  })

  it('reads "von"/"nach" (from/to) as where a trip starts and ends', () => {
    const back = trip('wien', 'vil')
    const list = [a, b, back]
    expect(searchTrips(list, stations, 'nach wien')).toEqual([b])
    expect(searchTrips(list, stations, 'von wien')).toEqual([back])
    expect(searchTrips(list, stations, 'from villach to wien')).toEqual([b])
    expect(searchTrips(list, stations, 'wien')).toEqual([b, back])
    expect(searchTrips(list, stations, 'ab villach rjx')).toEqual([b])
  })

  it('finds a renamed station right away (the cache follows the stations)', () => {
    const t = trip('vil', 'kla')
    expect(searchTrips([t], stations, 'klagenfurt')).toEqual([t])
    const renamed = new Map(stations).set('kla', { id: 'kla', name: 'Klagenfurt Lend', lat: 0, lon: 0 } as Station)
    expect(searchTrips([t], renamed, 'lend')).toEqual([t])
  })

  it('"notiz" / "note" finds the trips with a note', () => {
    expect(searchTrips(trips, stations, 'notiz')).toEqual([b])
    expect(searchTrips(trips, stations, 'note semmering')).toEqual([b])
  })

  it('filters by length with ">" and "<" (km, or mi)', () => {
    const long = trip('vil', 'wien', { distanceKm: 362 } as Partial<Trip>)
    const short = trip('vil', 'kla', { distanceKm: 38 } as Partial<Trip>)
    const list = [long, short, a]
    expect(searchTrips(list, stations, '>300')).toEqual([long])
    expect(searchTrips(list, stations, '< 50 km')).toEqual([short])
    expect(searchTrips(list, stations, '>200 mi')).toEqual([long])
    expect(searchTrips(list, stations, 'wien >100km')).toEqual([long])
  })

  it('needs every word, in any order; empty finds all', () => {
    expect(searchTrips(trips, stations, 'wien villach')).toEqual([b])
    expect(searchTrips(trips, stations, 'wien klagenfurt')).toEqual([])
    expect(searchTrips(trips, stations, '  ')).toEqual(trips)
  })
})
