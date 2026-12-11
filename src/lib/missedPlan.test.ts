import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { missedPlan } from './missedPlan'

const now = new Date('2026-12-11T09:00:00Z')
const trip = (over: Partial<Trip>): Trip =>
  ({ source: 'manual', originId: 'a', destinationId: 'b', legs: [], createdAt: '2026-12-01T10:00:00Z', departure: '2026-12-09T07:00:00Z', arrival: '2026-12-09T10:00:00Z', ...over }) as Trip

describe('missedPlan', () => {
  it('asks about the latest trip planned ahead that is over', () => {
    const older = trip({ id: 1, departure: '2026-12-08T07:00:00Z', arrival: '2026-12-08T08:00:00Z' })
    const newer = trip({ id: 2 })
    expect(missedPlan([older, newer], now)?.id).toBe(2)
  })

  it('does not ask about check-ins, confirmed, edited, demo, running or old trips', () => {
    expect(missedPlan([trip({ createdAt: '2026-12-09T06:50:00Z' })], now)).toBeNull()
    expect(missedPlan([trip({ confirmedAt: '2026-12-10T00:00:00Z' })], now)).toBeNull()
    expect(missedPlan([trip({ editedAt: '2026-12-10T00:00:00Z' })], now)).toBeNull()
    expect(missedPlan([trip({ source: 'demo' })], now)).toBeNull()
    expect(missedPlan([trip({ departure: '2026-12-11T08:00:00Z', arrival: '2026-12-11T10:00:00Z' })], now)).toBeNull()
    expect(missedPlan([trip({ departure: '2026-11-20T07:00:00Z', arrival: '2026-11-20T08:00:00Z' })], now)).toBeNull()
  })
})
