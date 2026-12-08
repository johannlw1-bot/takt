import { describe, expect, it } from 'vitest'
import type { MotisItinerary, MotisLeg } from '../../api/transitous'
import { localDay, mergeItineraries, onRequestedDay, parseWindowError } from './timeLogic'

const leg = (start: string, end: string, mode = 'HIGHSPEED_RAIL', name = 'RJ 659'): MotisLeg => ({
  mode,
  displayName: name,
  from: { name: 'Villach Hbf', lat: 46.6, lon: 13.8 },
  to: { name: 'Wien Hbf', lat: 48.2, lon: 16.4 },
  startTime: start,
  endTime: end,
})
const itin = (start: string, end: string, legs = [leg(start, end)]): MotisItinerary => ({ startTime: start, endTime: end, duration: 0, transfers: 0, legs })

describe('timetable window', () => {
  it('reads the loaded window from the MOTIS error', () => {
    const body = '{"error":"query time 2026-11-02 07:00 is outside of loaded timetable window [2026-11-07 00:00, 2027-12-08 00:00["}'
    expect(parseWindowError(body)).toEqual({ from: '2026-11-07', to: '2027-12-08' })
    expect(parseWindowError('{"error":"outside of loaded timetable window"}')).toBeUndefined()
    expect(parseWindowError('{"error":"unknown stop"}')).toBeNull()
  })
})

describe('requested day', () => {
  it('compares the local calendar day of departure, or of arrival for "Ankunft um"', () => {
    // 23:30 UTC is already the next day in Vienna: the zone matters.
    expect(localDay('2026-12-09T22:30:00Z', 'Europe/Vienna')).toBe('2026-12-09')
    expect(localDay('2026-12-09T23:30:00Z', 'Europe/Vienna')).toBe('2026-12-10')
    const night = itin('2026-12-09T20:30:00Z', '2026-12-10T05:00:00Z')
    expect(onRequestedDay(night, '2026-12-09', false, 'Europe/Vienna')).toBe(true)
    expect(onRequestedDay(night, '2026-12-09', true, 'Europe/Vienna')).toBe(false)
    expect(onRequestedDay(night, '2026-12-10', true, 'Europe/Vienna')).toBe(true)
  })
})

describe('mergeItineraries', () => {
  it('adds earlier and later pages without duplicates, sorted, transit only', () => {
    const a = itin('2026-12-09T07:36:00Z', '2026-12-09T11:36:00Z')
    const b = itin('2026-12-09T08:36:00Z', '2026-12-09T12:36:00Z')
    const early = itin('2026-12-09T06:36:00Z', '2026-12-09T10:36:00Z')
    const walk = itin('2026-12-09T06:00:00Z', '2026-12-09T09:00:00Z', [leg('2026-12-09T06:00:00Z', '2026-12-09T09:00:00Z', 'WALK')])
    const merged = mergeItineraries([a, b], [early, a, walk])
    expect(merged.map((x) => x.startTime)).toEqual(['2026-12-09T06:36:00Z', '2026-12-09T07:36:00Z', '2026-12-09T08:36:00Z'])
  })
})
