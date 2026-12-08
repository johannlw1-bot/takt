import { describe, expect, it } from 'vitest'
import type { Leg, Station, TransportMode, Trip } from '../types/transit'
import { austrianStateAt } from './austria'
import { computeBadges, isNightTrain, newlyEarned, type BadgeId } from './badges'

const st = (id: string, lat: number, lon: number, country = 'AT'): Station => ({ id, name: id, lat, lon, country, tz: 'Europe/Vienna' })
const S = {
  wien: st('wien', 48.185, 16.376),
  wien2: st('wien2', 48.21, 16.37),
  villach: st('villach', 46.618, 13.848),
  salzburg: st('salzburg', 47.813, 13.046),
  innsbruck: st('innsbruck', 47.263, 11.401),
  muenchen: st('muenchen', 48.14, 11.558, 'DE'),
  zuerich: st('zuerich', 47.378, 8.54, 'CH'),
  trieste: st('trieste', 45.657, 13.776, 'IT'),
}
const stations = new Map(Object.values(S).map((s) => [s.id, s]))

let nextId = 1
function trip(from: Station, to: Station, departure: string, opts: { mode?: TransportMode; km?: number; arrival?: string; line?: string } = {}): Trip {
  const mode = opts.mode ?? 'train'
  const leg: Leg = { mode, line: opts.line, fromId: from.id, toId: to.id, departure, arrival: opts.arrival, distanceKm: opts.km ?? 10 }
  return { id: nextId++, mode, line: opts.line, originId: from.id, destinationId: to.id, departure, arrival: opts.arrival, legs: [leg], source: 'transitous', createdAt: departure }
}

const byId = (trips: Trip[]) => Object.fromEntries(computeBadges(trips, stations).map((b) => [b.id, b])) as Record<BadgeId, ReturnType<typeof computeBadges>[number]>

describe('badges', () => {
  it('has nothing without trips and ignores demo trips', () => {
    const demo = { ...trip(S.wien, S.villach, '2026-01-01T10:00:00Z'), source: 'demo' as const }
    const b = byId([demo])
    expect(Object.values(b).every((x) => !x.earnedAt)).toBe(true)
    expect(b['states'].progress).toEqual({ current: 0, total: 9 })
  })

  it('dates the first trip and the km milestones by the trip that reached them', () => {
    const trips = [
      trip(S.villach, S.wien, '2026-03-01T08:00:00Z', { km: 600, arrival: '2026-03-01T12:00:00Z' }),
      trip(S.wien, S.salzburg, '2026-02-01T08:00:00Z', { km: 300 }),
      trip(S.salzburg, S.wien, '2026-04-01T08:00:00Z', { km: 300, arrival: '2026-04-01T11:00:00Z' }),
    ]
    const b = byId(trips)
    expect(b['first-trip'].earnedAt).toBe('2026-02-01T08:00:00Z')
    expect(b['km-1000'].earnedAt).toBe('2026-04-01T11:00:00Z')
    expect(b['km-3000'].earnedAt).toBeUndefined()
    expect(b['km-3000'].progress).toEqual({ current: 1200, total: 3000 })
  })

  it('knows night trains: a train from 21:00 that arrives the next day', () => {
    const night = trip(S.wien, S.muenchen, '2026-05-01T20:30:00Z', { arrival: '2026-05-02T05:00:00Z' }) // 22:30 → 07:00 local
    const evening = trip(S.wien, S.salzburg, '2026-05-01T17:30:00Z', { arrival: '2026-05-01T20:00:00Z' }) // 19:30 → 22:00
    const lateBus = trip(S.wien, S.muenchen, '2026-05-01T20:30:00Z', { mode: 'bus', arrival: '2026-05-02T05:00:00Z' })
    expect(isNightTrain(night.legs[0], night, stations)).toBe(true)
    expect(isNightTrain(evening.legs[0], evening, stations)).toBe(false)
    expect(isNightTrain(lateBus.legs[0], lateBus, stations)).toBe(false)
    expect(byId([evening, night])['night-train'].earnedAt).toBe('2026-05-02T05:00:00Z')
  })

  it('earns Gipfelstürmer with the first cable car', () => {
    const b = byId([trip(S.innsbruck, S.innsbruck, '2026-06-01T09:00:00Z', { mode: 'cable-car' }), trip(S.innsbruck, S.innsbruck, '2026-07-01T09:00:00Z', { mode: 'cable-car' })])
    expect(b['summit'].earnedAt).toBe('2026-06-01T09:00:00Z')
  })

  it('counts countries up to four for Grenzgänger', () => {
    const three = [trip(S.wien, S.muenchen, '2026-01-01T08:00:00Z'), trip(S.muenchen, S.zuerich, '2026-01-02T08:00:00Z')]
    expect(byId(three)['border-crosser'].progress).toEqual({ current: 3, total: 4 })
    const four = [...three, trip(S.villach, S.trieste, '2026-01-03T08:00:00Z')]
    expect(byId(four)['border-crosser'].earnedAt).toBe('2026-01-03T08:00:00Z')
  })

  it('needs all six modes for Alle Öffis', () => {
    const modes: TransportMode[] = ['train', 'bus', 'tram', 'metro', 'ferry']
    const trips = modes.map((mode, i) => trip(S.wien, S.wien2, `2026-01-0${i + 1}T08:00:00Z`, { mode }))
    expect(byId(trips)['all-modes'].progress).toEqual({ current: 5, total: 6 })
    expect(byId([...trips, trip(S.innsbruck, S.innsbruck, '2026-02-01T08:00:00Z', { mode: 'cable-car' })])['all-modes'].earnedAt).toBe('2026-02-01T08:00:00Z')
  })

  it('finds Austrian states from the stops, also the ones passed on the way', () => {
    expect(austrianStateAt(16.376, 48.185)).toBe('Wien')
    expect(austrianStateAt(13.848, 46.618)).toBe('Kärnten')
    expect(austrianStateAt(11.558, 48.14)).toBeNull()
    const t = trip(S.villach, S.wien, '2026-01-01T08:00:00Z')
    t.legs[0].stops = [
      { id: 'villach', name: 'Villach', lat: 46.618, lon: 13.848 },
      { id: 'graz', name: 'Graz', lat: 47.072, lon: 15.417 },
      { id: 'wnst', name: 'Wiener Neustadt', lat: 47.811, lon: 16.234 },
      { id: 'wien', name: 'Wien', lat: 48.185, lon: 16.376 },
    ]
    const b = byId([t])['states']
    expect(b.progress).toEqual({ current: 4, total: 9 })
    expect(b.collected?.sort()).toEqual(['Kärnten', 'Niederösterreich', 'Steiermark', 'Wien'])
  })

  it('collects Vienna U-Bahn lines, only in Vienna', () => {
    const lines = ['U1', 'U 2', 'u3', 'U4']
    const trips = lines.map((line, i) => trip(S.wien, S.wien2, `2026-01-0${i + 1}T08:00:00Z`, { mode: 'metro', line }))
    const elsewhere = trip(S.muenchen, S.muenchen, '2026-01-09T08:00:00Z', { mode: 'metro', line: 'U6' })
    const b = byId([...trips, elsewhere])['vienna-ubahn']
    expect(b.progress).toEqual({ current: 4, total: 5 })
    expect(b.earnedAt).toBeUndefined()
    const done = byId([...trips, trip(S.wien, S.wien2, '2026-01-10T08:00:00Z', { mode: 'metro', line: 'U6' })])['vienna-ubahn']
    expect(done.earnedAt).toBe('2026-01-10T08:00:00Z')
  })

  it('reports what a new trip unlocked', () => {
    const before = computeBadges([], stations)
    const after = computeBadges([trip(S.wien, S.villach, '2026-01-01T08:00:00Z', { km: 1200 })], stations)
    expect(newlyEarned(before, after).map((b) => b.id)).toEqual(['first-trip', 'km-1000'])
    expect(newlyEarned(after, after)).toEqual([])
  })
})
