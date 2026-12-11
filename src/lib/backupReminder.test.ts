import { describe, expect, it } from 'vitest'
import type { Trip } from '../types/transit'
import { BACKUP_AFTER, backupDue, snoozeUntil } from './backupReminder'

const trips = (n: number, createdAt: string, source: Trip['source'] = 'manual') =>
  Array.from({ length: n }, (_, i) => ({ id: i, source, createdAt, legs: [], mode: 'train', originId: 'a', destinationId: 'b', departure: createdAt }) as Trip)
const now = new Date('2026-12-11T08:00:00Z')

describe('backup reminder', () => {
  it('counts trips added since the last export', () => {
    const list = [...trips(5, '2026-01-01T00:00:00Z'), ...trips(BACKUP_AFTER, '2026-11-01T00:00:00Z')]
    expect(backupDue(list, '2026-06-01T00:00:00Z', '', now)).toBe(BACKUP_AFTER)
    expect(backupDue(list, '2026-11-02T00:00:00Z', '', now)).toBeNull()
    // Never exported: every trip counts.
    expect(backupDue(list, '', '', now)).toBe(BACKUP_AFTER + 5)
  })

  it('stays quiet while snoozed, and for demo trips', () => {
    expect(backupDue(trips(30, '2026-11-01T00:00:00Z'), '', snoozeUntil(now), now)).toBeNull()
    expect(backupDue(trips(30, '2026-11-01T00:00:00Z'), '', '2026-12-01T00:00:00Z', now)).toBe(30)
    expect(backupDue(trips(30, '2026-11-01T00:00:00Z', 'demo'), '', '', now)).toBeNull()
  })
})
