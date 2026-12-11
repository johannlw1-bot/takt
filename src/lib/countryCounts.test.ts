import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { countryCounts } from './countryCounts'

const stations = new Map([
  ['vil', { id: 'vil', country: 'at' }],
  ['tar', { id: 'tar', country: 'IT' }],
  ['lju', { id: 'lju', country: 'SI' }],
  ['x', { id: 'x' }],
]) as unknown as Map<string, Station>
const trip = (legs: [string, string][], source: Trip['source'] = 'manual') => ({ source, legs: legs.map(([fromId, toId]) => ({ fromId, toId })) }) as unknown as Trip

describe('countryCounts', () => {
  it('counts each trip once per country, most first', () => {
    const trips = [trip([['vil', 'tar']]), trip([['tar', 'vil'], ['vil', 'vil']]), trip([['vil', 'lju']]), trip([['vil', 'x']]), trip([['lju', 'lju']], 'demo')]
    expect(countryCounts(trips, stations)).toEqual([
      { code: 'AT', trips: 4 },
      { code: 'IT', trips: 2 },
      { code: 'SI', trips: 1 },
    ])
  })
})
