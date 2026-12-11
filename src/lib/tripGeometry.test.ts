import { describe, expect, it } from 'vitest'
import type { Leg, Station } from '../types/transit'
import { legPath } from './tripGeometry'

const stations = new Map<string, Station>([
  ['a', { id: 'a', name: 'A', lat: 46.6, lon: 13.8 }],
  ['b', { id: 'b', name: 'B', lat: 48.2, lon: 16.4 }],
])
const base: Leg = { mode: 'train', fromId: 'a', toId: 'b', departure: '2026-12-08T06:00:00Z' }
const stop = (id: string, lon: number, lat: number) => ({ id, name: id, lat, lon })

describe('legPath', () => {
  it('follows the real track point for point', () => {
    const geometry: [number, number][] = [[13.8, 46.6], [14.3, 46.62], [15.4, 47.07], [16.4, 48.2]]
    expect(legPath({ ...base, geometry, stops: [stop('a', 13.8, 46.6), stop('k', 14.3, 46.62), stop('b', 16.4, 48.2)] }, stations)).toEqual({ path: geometry, dashed: false })
  })

  it('goes stop by stop through every stop when the track is missing', () => {
    const stops = [stop('a', 13.8, 46.6), stop('k', 14.3, 46.62), stop('g', 15.4, 47.07), stop('b', 16.4, 48.2)]
    expect(legPath({ ...base, stops }, stations)).toEqual({ path: [[13.8, 46.6], [14.3, 46.62], [15.4, 47.07], [16.4, 48.2]], dashed: false })
  })

  it('only draws a dashed start-to-end arc when nothing else is known', () => {
    const route = legPath({ ...base, stops: [stop('a', 13.8, 46.6), stop('b', 16.4, 48.2)] }, stations)!
    expect(route.dashed).toBe(true)
    expect(route.path[0]).toEqual([13.8, 46.6])
    expect(route.path.at(-1)).toEqual([16.4, 48.2])
  })
})

describe('framingPoints', () => {
  it('keeps short paths whole and samples long ones to 64 points with both ends', async () => {
    const { framingPoints } = await import('./tripGeometry')
    const long = Array.from({ length: 4000 }, (_, i) => [13 + i / 1000, 46 + Math.sin(i / 300)] as [number, number])
    const trip = { legs: [{ fromId: 'a', toId: 'b', geometry: long }] } as unknown as import('../types/transit').Trip
    const points = framingPoints(trip, new Map())
    expect(points).toHaveLength(64)
    expect(points[0]).toEqual(long[0])
    expect(points[63]).toEqual(long[3999])
    const short = { legs: [{ fromId: 'a', toId: 'b', geometry: long.slice(0, 10) }] } as unknown as import('../types/transit').Trip
    expect(framingPoints(short, new Map())).toHaveLength(10)
  })
})
