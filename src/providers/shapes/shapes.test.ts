import { describe, expect, it } from 'vitest'
import type { Leg, LonLat, Station, Trip } from '../../types/transit'
import type { RouteShapeProvider } from '../types'
import { resolveLegShape, resolveTripShapes, withGeometrySource } from './resolveShape'
import { sampleWaypoints, VALHALLA_MAX_LOCATIONS, valhallaBus } from './roadShapes'

const stations = new Map<string, Station>([
  ['a', { id: 'a', name: 'Döbriach', lat: 46.7697, lon: 13.6478 }],
  ['b', { id: 'b', name: 'Spittal', lat: 46.7975, lon: 13.495 }],
])
const stops = [
  { id: 'a', name: 'Döbriach', lat: 46.7697, lon: 13.6478 },
  { id: 'm', name: 'Millstatt', lat: 46.8045, lon: 13.5797 },
  { id: 'b', name: 'Spittal', lat: 46.7975, lon: 13.495 },
]
const bus: Leg = { mode: 'bus', fromId: 'a', toId: 'b', departure: '2026-12-08T06:12:00Z', distanceKm: 12, stops }
const road: LonLat[] = [[13.6478, 46.7697], [13.62, 46.78], [13.5797, 46.8045], [13.54, 46.8], [13.495, 46.7975]]

const provider = (over: Partial<RouteShapeProvider> & Pick<RouteShapeProvider, 'shape'>): RouteShapeProvider => ({
  id: 'fake',
  source: 'road',
  supports: (m) => m === 'bus',
  ...over,
})

describe('route shape fallback chain', () => {
  it('(a) keeps the timetable track and asks nobody', async () => {
    let asked = false
    const p = provider({ shape: async () => ((asked = true), road) })
    const leg = await resolveLegShape({ ...bus, geometry: road }, stations, undefined, [p])
    expect(leg.geometrySource).toBe('timetable')
    expect(asked).toBe(false)
  })

  it('(b) routes a bus over the road network and measures it', async () => {
    const leg = await resolveLegShape(bus, stations, undefined, [provider({ shape: async () => road })])
    expect(leg).toMatchObject({ geometry: road, geometrySource: 'road' })
    expect(leg.distanceKm).toBeGreaterThan(12)
  })

  it('(b) passes on to the next source when one fails or has nothing', async () => {
    const down = provider({ id: 'down', shape: async () => Promise.reject(new Error('503')) })
    const empty = provider({ id: 'empty', shape: async () => null })
    const second = provider({ id: 'second', shape: async () => road })
    expect((await resolveLegShape(bus, stations, undefined, [down, empty, second])).geometrySource).toBe('road')
  })

  it('(b) refuses a routed line with a big detour', async () => {
    const detour: LonLat[] = [[13.6478, 46.7697], [15, 47.5], [13.495, 46.7975]]
    const leg = await resolveLegShape(bus, stations, undefined, [provider({ shape: async () => detour })])
    expect(leg.geometry).toBeUndefined()
    expect(leg.geometrySource).toBe('stops')
  })

  it('(c) trains without a track go stop by stop (no rail routing yet)', async () => {
    const train = { ...bus, mode: 'train' as const }
    const leg = await resolveLegShape(train, stations, undefined, [provider({ shape: async () => road })])
    expect(leg.geometry).toBeUndefined()
    expect(leg.geometrySource).toBe('stops')
  })

  it('(d) with only start and end and no routing: a dashed arc', async () => {
    const ferry: Leg = { mode: 'ferry', fromId: 'a', toId: 'b', departure: 'x' }
    expect((await resolveLegShape(ferry, stations, undefined, [])).geometrySource).toBe('arc')
  })

  it('updates the trip distance from routed legs', async () => {
    const trip = { legs: [bus], distanceKm: 12 } as Trip
    const resolved = await resolveTripShapes(trip, stations, undefined, [provider({ shape: async () => road })])
    expect(resolved.distanceKm).toBeGreaterThan(12)
  })
})

describe('withGeometrySource', () => {
  it('marks stored tracks as timetable, else stops or arc', () => {
    const t = withGeometrySource({ legs: [{ ...bus, geometry: road }, bus, { ...bus, stops: undefined }] })
    expect(t.legs.map((l) => l.geometrySource)).toEqual(['timetable', 'stops', 'arc'])
  })
})

describe('sampleWaypoints', () => {
  it('keeps start and end and spreads the rest evenly', () => {
    const pts: LonLat[] = Array.from({ length: 50 }, (_, i) => [i, 0])
    const s = sampleWaypoints(pts, 5)
    expect(s).toEqual([[0, 0], [12, 0], [25, 0], [37, 0], [49, 0]])
    expect(sampleWaypoints(pts.slice(0, 3), 5)).toHaveLength(3)
  })
})

describe('Valhalla request', () => {
  it('sends at most 10 locations (the FOSSGIS limit), start and end included', async () => {
    const stops: LonLat[] = Array.from({ length: 19 }, (_, i) => [13.6 - i * 0.01, 46.77 + i * 0.002])
    let url = ''
    const realFetch = globalThis.fetch
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      url = String(input)
      return new Response(JSON.stringify({ trip: { legs: [] } }))
    }) as typeof fetch
    try {
      await valhallaBus.shape(stops, 'bus')
    } finally {
      globalThis.fetch = realFetch
    }
    const locations = JSON.parse(decodeURIComponent(url.split('json=')[1])).locations
    expect(locations).toHaveLength(VALHALLA_MAX_LOCATIONS)
    expect([locations[0].lon, locations[0].lat]).toEqual(stops[0])
    expect([locations.at(-1).lon, locations.at(-1).lat]).toEqual(stops.at(-1))
  })
})
