import { describe, expect, it } from 'vitest'
import type { Station, Trip } from '../types/transit'
import { tripIcs } from './ics'

const stations = new Map([
  ['a', { id: 'a', name: 'Villach Hbf' }],
  ['b', { id: 'b', name: 'Wien Hbf' }],
  ['c', { id: 'c', name: 'Bruck/Mur, Bahnhof' }],
]) as unknown as Map<string, Station>

describe('tripIcs', () => {
  it('writes one event in UTC with line, route and place', () => {
    const trip = {
      originId: 'a',
      destinationId: 'b',
      departure: '2026-12-15T07:13:00+01:00',
      arrival: '2026-12-15T10:47:00+01:00',
      legs: [{ line: 'RJX 638', fromId: 'a', toId: 'b' }],
    } as unknown as Trip
    const ics = tripIcs(trip, stations, new Date('2026-12-11T05:00:00Z'))
    expect(ics).toContain('DTSTART:20261215T061300Z')
    expect(ics).toContain('DTEND:20261215T094700Z')
    expect(ics).toContain('SUMMARY:RJX 638 Villach Hbf → Wien Hbf')
    expect(ics).toContain('LOCATION:Villach Hbf')
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR')
    expect(ics).not.toContain('DESCRIPTION')
    expect(ics).toMatch(/^UID:transitly-/m)
  })

  it('lists the changes and the note, escaped', () => {
    const trip = {
      originId: 'a',
      destinationId: 'b',
      departure: '2026-12-15T07:13:00+01:00',
      note: 'Platz 45; Wagen 3',
      legs: [
        { line: 'S1', fromId: 'a', toId: 'c', arrival: '2026-12-15T08:00:00+01:00' },
        { line: 'RJ 1', fromId: 'c', toId: 'b', arrival: '2026-12-15T10:00:00+01:00' },
      ],
    } as unknown as Trip
    const ics = tripIcs(trip, stations)
    expect(ics).toContain('DTEND:20261215T090000Z')
    expect(ics).toContain('DESCRIPTION:S1 Villach Hbf → Bruck/Mur\\, Bahnhof\\nRJ 1 Bruck/Mur\\, Bahnhof → Wien Hbf\\n\\nPlatz 45\\; Wagen 3')
  })
})
