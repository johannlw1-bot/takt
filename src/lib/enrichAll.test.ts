import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { ENRICH_GAP_MS, enrichAll, missingRoute } from './enrichAll'
import type { EnrichResult } from './enrich'

const trip = (id: number, geometry?: [number, number][]): Trip => ({
  id,
  mode: 'bus',
  originId: 'a',
  destinationId: 'b',
  departure: '2026-03-02T06:00:00Z',
  legs: [{ mode: 'bus', fromId: 'a', toId: 'b', departure: '2026-03-02T06:00:00Z', geometry }],
  source: 'manual',
  createdAt: '',
})
const track: [number, number][] = [[0, 0], [1, 1]]

function deps(results: Record<number, EnrichResult['status']>, roads: number[] = []) {
  const updated: number[] = []
  const waits: number[] = []
  return {
    updated,
    waits,
    deps: {
      enrich: async (t: Trip): Promise<EnrichResult> => {
        const status = results[t.id!] ?? 'not-found'
        return status === 'ok' ? { status, trip: { ...t, legs: [{ ...t.legs[0], detailed: true, geometry: track }] } } : { status }
      },
      shape: async (t: Trip) => (roads.includes(t.id!) ? { ...t, legs: [{ ...t.legs[0], geometry: track }] } : t),
      update: async (id: number) => void updated.push(id),
      wait: async (ms: number) => void waits.push(ms),
    },
  }
}

describe('completing many trips', () => {
  it('only takes trips still drawn as a dashed line', () => {
    expect(missingRoute(trip(1))).toBe(true)
    expect(missingRoute(trip(2, track))).toBe(false)
    expect(missingRoute({ ...trip(3), source: 'demo' })).toBe(false)
  })

  it('timetable first, then the road; saves what got better, one trip a second', async () => {
    const d = deps({ 1: 'ok', 2: 'not-found', 3: 'not-found' }, [2])
    const r = await enrichAll([trip(1), trip(2), trip(3)], d.deps, () => {}, new AbortController().signal)
    expect(r).toEqual({ improved: 2, unchanged: 1, offline: false })
    expect(d.updated).toEqual([1, 2])
    expect(d.waits).toEqual([ENRICH_GAP_MS, ENRICH_GAP_MS])
  })

  it('stops when offline and when cancelled', async () => {
    const d = deps({ 1: 'ok', 2: 'offline' })
    expect(await enrichAll([trip(1), trip(2), trip(3)], d.deps, () => {}, new AbortController().signal)).toEqual({ improved: 1, unchanged: 0, offline: true })
    const ctrl = new AbortController()
    ctrl.abort()
    expect((await enrichAll([trip(1)], deps({}).deps, () => {}, ctrl.signal)).improved).toBe(0)
  })
})
