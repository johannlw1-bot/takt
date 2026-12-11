import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { stopCollection } from './stopCollection'

const st = (id: string, name: string) => [id, { id, name } as Station] as const
const stations = new Map([st('vil', 'Villach Hbf'), st('wien', 'Wien Hbf'), st('bruck', 'Bruck/Mur'), st('ags', 'Arnoldstein')])
const trip = (legs: [string, string][], source: Trip['source'] = 'manual') => ({ source, legs: legs.map(([fromId, toId]) => ({ fromId, toId })) }) as unknown as Trip

describe('stopCollection', () => {
  it('counts each trip once per stop got on, off or changed at; most used first, then A–Z', () => {
    const trips = [
      trip([['vil', 'bruck'], ['bruck', 'wien']]),
      trip([['wien', 'vil']]),
      trip([['vil', 'ags']]),
      trip([['vil', 'wien']], 'demo'),
    ]
    expect(stopCollection(trips, stations).map((s) => `${s.station.name} ${s.count}`)).toEqual([
      'Villach Hbf 3',
      'Wien Hbf 2',
      'Arnoldstein 1',
      'Bruck/Mur 1',
    ])
  })
})
