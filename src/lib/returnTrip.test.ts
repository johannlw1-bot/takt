import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { returnStops, tripStops } from './returnTrip'

const stations = new Map<string, Station>([
  ['a', { id: 'a', name: 'Villach Hbf', lat: 46.6, lon: 13.8 }],
  ['b', { id: 'b', name: 'Wien Hbf', lat: 48.2, lon: 16.4 }],
])
const trip = { originId: 'a', destinationId: 'b' } as Trip

describe('return trip', () => {
  it('swaps origin and destination', () => {
    const back = returnStops(trip, stations)
    expect(back?.from.name).toBe('Wien Hbf')
    expect(back?.to.name).toBe('Villach Hbf')
  })

  it('the same way again keeps the order', () => {
    expect(tripStops(trip, stations)?.from.name).toBe('Villach Hbf')
  })

  it('is null when a station is missing', () => {
    expect(returnStops({ ...trip, originId: 'x' }, stations)).toBeNull()
  })
})
