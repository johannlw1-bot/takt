import { describe, expect, it } from 'vitest'
import type { Station, Trip, TransportMode } from '../types/transit'
import { legKm } from './stats'
import { CITY_FLAT_EUR, estimatedFareEur, klimaTicketBalance, oneYearFrom } from './klimaTicket'

const at = (id: string, lat: number, lon: number): Station => ({ id, name: id, lat, lon, country: 'AT', tz: 'Europe/Vienna' })
const stations = new Map<string, Station>([
  ['villach', at('villach', 46.6189, 13.8481)],
  ['wien', at('wien', 48.1851, 16.3762)],
  ['steph', at('steph', 48.2085, 16.3721)],
  ['kagran', at('kagran', 48.2425, 16.4329)],
  ['tarvis', { id: 'tarvis', name: 'Tarvisio', lat: 46.5047, lon: 13.5866, country: 'IT', tz: 'Europe/Rome' }],
])

const trip = (mode: TransportMode, from: string, to: string, departure: string): Trip => ({
  mode,
  originId: from,
  destinationId: to,
  departure,
  legs: [{ mode, fromId: from, toId: to, departure }],
  source: 'manual',
  createdAt: departure,
})

describe('KlimaTicket estimate', () => {
  it('prices rides by mode and distance', () => {
    expect(estimatedFareEur('metro', 5)).toBe(CITY_FLAT_EUR)
    expect(estimatedFareEur('train', 4)).toBe(2.6) // minimum fare
    expect(estimatedFareEur('train', 375)).toBeCloseTo(50 * 0.25 + 325 * 0.17)
    expect(estimatedFareEur('cable-car', 3)).toBe(0) // not covered
    expect(estimatedFareEur('ferry', 10)).toBe(0)
  })

  it('counts only rides in Austria within the validity period', () => {
    const trips = [
      trip('train', 'villach', 'wien', '2026-03-01T07:00:00Z'),
      trip('metro', 'steph', 'kagran', '2026-03-02T07:00:00Z'),
      trip('train', 'villach', 'tarvis', '2026-03-03T07:00:00Z'), // abroad
      trip('metro', 'steph', 'kagran', '2027-03-02T07:00:00Z'), // after the ticket
      // 23:30 UTC on 28 Feb is already 1 March in Vienna: inside.
      trip('metro', 'kagran', 'steph', '2026-02-28T23:30:00Z'),
    ]
    const b = klimaTicketBalance(trips, stations, { priceEur: 1300, from: '2026-03-01', to: '2027-02-28' })
    expect(b.rides).toBe(3)
    // Two city rides plus Villach–Wien (no track here, so the straight line).
    const villachWien = estimatedFareEur('train', legKm(trips[0].legs[0], trips[0], stations))
    expect(b.valueEur).toBeCloseTo(2 * CITY_FLAT_EUR + villachWien)
    expect(b.balanceEur).toBeCloseTo(b.valueEur - 1300)
  })

  it('a year of validity ends the day before', () => {
    expect(oneYearFrom('2026-03-01')).toBe('2027-02-28')
    expect(oneYearFrom('2028-02-29')).toBe('2029-02-28')
  })
})
