import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { findDuplicate } from './duplicates'

const stations = new Map<string, Station>([
  ['villach', { id: 'villach', name: 'Villach Hbf', lat: 46.6189, lon: 13.8481 }],
  ['osm:villach', { id: 'osm:villach', name: 'Villach Hauptbahnhof', lat: 46.6192, lon: 13.8476 }],
  ['wien', { id: 'wien', name: 'Wien Hbf', lat: 48.1851, lon: 16.3762 }],
  ['spittal', { id: 'spittal', name: 'Spittal', lat: 46.7979, lon: 13.4962 }],
])
const trip = (from: string, to: string, departure: string, source: Trip['source'] = 'transitous', id?: number): Trip => ({
  id,
  mode: 'train',
  originId: from,
  destinationId: to,
  departure,
  legs: [{ mode: 'train', fromId: from, toId: to, departure }],
  source,
  createdAt: departure,
})

describe('duplicate trips', () => {
  const saved = [trip('villach', 'wien', '2026-12-15T07:33:00+01:00', 'transitous', 1), trip('spittal', 'wien', '2026-12-16T07:33:00+01:00', 'demo', 2)]

  it('finds the same trip, also from another source and written in another offset', () => {
    expect(findDuplicate(trip('osm:villach', 'wien', '2026-12-15T06:35:00Z', 'manual'), saved, stations)?.id).toBe(1)
  })

  it('a different time, route or a demo trip is no duplicate', () => {
    expect(findDuplicate(trip('villach', 'wien', '2026-12-15T08:33:00+01:00'), saved, stations)).toBeUndefined()
    expect(findDuplicate(trip('wien', 'villach', '2026-12-15T07:33:00+01:00'), saved, stations)).toBeUndefined()
    expect(findDuplicate(trip('spittal', 'wien', '2026-12-16T07:33:00+01:00'), saved, stations)).toBeUndefined()
  })
})
