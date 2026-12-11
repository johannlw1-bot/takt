import type { Trip } from '../types/transit'
import { realTrips } from './stats'

/** New trips since the last export before the reminder shows. */
export const BACKUP_AFTER = 20
/** "Later" waits this long. */
export const SNOOZE_DAYS = 14

/**
 * How many trips were added since the last export, when that's enough to suggest a backup (null:
 * no reminder). Everything lives only on this device; one export file keeps it safe.
 */
export function backupDue(trips: Trip[], lastExportAt: string, snoozedUntil: string, now = new Date()): number | null {
  if (snoozedUntil && Date.parse(snoozedUntil) > now.getTime()) return null
  const since = lastExportAt ? Date.parse(lastExportAt) : -Infinity
  const added = realTrips(trips).filter((t) => Date.parse(t.createdAt) > since).length
  return added >= BACKUP_AFTER ? added : null
}

export const snoozeUntil = (now = new Date()) => new Date(now.getTime() + SNOOZE_DAYS * 86_400_000).toISOString()
