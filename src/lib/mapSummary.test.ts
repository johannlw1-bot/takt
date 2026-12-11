import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { mapSummary } from './mapSummary'

const stations = new Map([
  ['a', { id: 'a', name: 'Villach Hbf' }],
  ['b', { id: 'b', name: 'Wien Hbf' }],
  ['c', { id: 'c', name: 'Spittal' }],
]) as unknown as Map<string, Station>
const trips = [
  { id: 1, originId: 'a', destinationId: 'b' },
  { id: 2, originId: 'b', destinationId: 'a' },
  { id: 3, originId: 'a', destinationId: 'c' },
] as Trip[]

describe('mapSummary', () => {
  it('counts trips and distinct places in the overview', () => {
    expect(mapSummary(trips, stations, null)).toEqual({ kind: 'all', trips: 3, places: 3 })
    expect(mapSummary([], stations, null)).toEqual({ kind: 'empty' })
  })
  it('names the focused trip', () => {
    expect(mapSummary(trips, stations, 3)).toEqual({ kind: 'trip', from: 'Villach Hbf', to: 'Spittal' })
  })
})
