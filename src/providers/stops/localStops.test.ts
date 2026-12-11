import { describe, expect, it } from 'vitest'
import type { Station } from '../../types/transit'
import { searchLocalStops, stationToCandidate } from './localStops'
import { mergeStops, rankStops } from './merge'

const stations: Station[] = [
  { id: 'at-Railway_Pat:42:3654', name: 'Villach Hbf', city: 'Villach', country: 'AT', tz: 'Europe/Vienna', lat: 46.6189, lon: 13.8481 },
  { id: 'osm:N123', name: 'Döbriach Seezentrum', city: 'Radenthein', country: 'AT', tz: 'Europe/Vienna', lat: 46.7724, lon: 13.6459 },
  { id: 'at-Railway_Pat:49:1', name: 'Wien Hauptbahnhof', city: 'Wien', country: 'AT', tz: 'Europe/Vienna', lat: 48.1852, lon: 16.3762 },
]

describe('local stops (your own stations)', () => {
  it('keeps the timetable identity of a saved station, but not an OSM id', () => {
    expect(stationToCandidate(stations[0])).toMatchObject({ transitousId: 'at-Railway_Pat:42:3654', sources: ['local'], tz: 'Europe/Vienna' })
    expect(stationToCandidate(stations[1]).transitousId).toBeUndefined()
  })

  it('finds saved stations by what was typed, offline', () => {
    expect(searchLocalStops('vill', stations).map((s) => s.name)).toEqual(['Villach Hbf'])
    expect(searchLocalStops('Wien Hbf', stations).map((s) => s.name)).toEqual(['Wien Hauptbahnhof'])
    expect(searchLocalStops('Salzburg', stations)).toEqual([])
  })

  it('ranks your own station above an equally good online hit', () => {
    const online = { ...stationToCandidate({ ...stations[2], id: 'x', name: 'Wien Hbf (U)', lat: 48.19, lon: 16.38 }), sources: ['osm' as const], transitousId: undefined }
    const ranked = rankStops(mergeStops([searchLocalStops('Wien', stations), [online]]), 'Wien')
    expect(ranked[0].name).toBe('Wien Hauptbahnhof')
  })
})
