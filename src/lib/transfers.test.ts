import { describe, expect, it } from 'vitest'
import type { Leg } from '../types/transit'
import { transferMinutes } from './transfers'

const leg = (departure: string, arrival?: string): Leg => ({ mode: 'train', fromId: 'a', toId: 'b', departure, arrival })

describe('transfer time', () => {
  it('counts the minutes between arriving and leaving', () => {
    expect(transferMinutes(leg('2026-12-11T07:00:00Z', '2026-12-11T07:40:00Z'), leg('2026-12-11T07:52:00Z'))).toBe(12)
  })

  it('is unknown without an arrival or when the times overlap', () => {
    expect(transferMinutes(leg('2026-12-11T07:00:00Z'), leg('2026-12-11T07:52:00Z'))).toBeNull()
    expect(transferMinutes(leg('2026-12-11T07:00:00Z', '2026-12-11T08:00:00Z'), leg('2026-12-11T07:52:00Z'))).toBeNull()
  })
})
