import { describe, expect, it } from 'vitest'
import { NETWORKS } from '../data/networks'
import type { Leg, Station, Trip, TransportMode } from '../types/transit'
import { lineCode, networkProgress } from './networks'

const stations = new Map<string, Station>([
  ['steph', { id: 'steph', name: 'Stephansplatz', lat: 48.2085, lon: 16.3721 }],
  ['kagran', { id: 'kagran', name: 'Kagran', lat: 48.2425, lon: 16.4329 }],
  ['jakomini', { id: 'jakomini', name: 'Jakominiplatz', lat: 47.0667, lon: 15.4421 }],
  ['villach', { id: 'villach', name: 'Villach Hbf', lat: 46.6189, lon: 13.8481 }],
  ['spittal', { id: 'spittal', name: 'Spittal-Millstättersee', lat: 46.7979, lon: 13.4962 }],
  ['munich', { id: 'munich', name: 'Marienplatz', lat: 48.137, lon: 11.575 }],
])

let n = 0
const trip = (mode: TransportMode, line: string, from: string, to: string): Trip => {
  const departure = `2026-12-${String(++n).padStart(2, '0')}T08:00:00Z`
  const leg: Leg = { mode, line, fromId: from, toId: to, departure }
  return { mode, line, originId: from, destinationId: to, departure, legs: [leg], source: 'transitous', createdAt: departure }
}

describe('line codes', () => {
  it('reduces what timetables write to the bare code', () => {
    expect(lineCode('U 6')).toBe('U6')
    expect(lineCode('STR 49')).toBe('49')
    expect(lineCode('Tram D')).toBe('D')
    expect(lineCode('s2')).toBe('S2')
    expect(lineCode('  ')).toBeUndefined()
  })
})

describe('network progress', () => {
  it('counts each line once, only in its city and mode', () => {
    const trips = [
      trip('metro', 'U1', 'steph', 'kagran'),
      trip('metro', 'U1', 'kagran', 'steph'),
      trip('metro', 'U3', 'munich', 'munich'), // Munich's U3 is not Vienna's
      trip('bus', 'U2', 'steph', 'kagran'), // wrong mode
      trip('tram', 'STR 4', 'jakomini', 'jakomini'),
      trip('train', 'S1', 'villach', 'spittal'),
    ]
    const progress = networkProgress(trips, stations)
    const byId = new Map(progress.map((p) => [p.network.id, [...p.ridden.keys()]]))
    expect(byId.get('wien-ubahn')).toEqual(['U1'])
    expect(byId.get('graz-tram')).toEqual(['4'])
    expect(byId.get('sbahn-kaernten')).toEqual(['S1'])
    expect(byId.get('wien-tram')).toEqual([])
    // Started networks first, the untouched one last.
    expect(progress.at(-1)?.network.id).toBe('wien-tram')
  })

  it('every network lists unique lines and a sane area', () => {
    for (const net of NETWORKS) {
      expect(new Set(net.lines).size).toBe(net.lines.length)
      const [w, s, e, nn] = net.bbox
      expect(w).toBeLessThan(e)
      expect(s).toBeLessThan(nn)
    }
  })
})
