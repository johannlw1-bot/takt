import type { Leg } from '../types/transit'

/** Below this a change is tight (minutes). */
export const TIGHT_MIN = 5

/** Minutes between getting off one leg and the next leaving; null when a time is missing or odd. */
export function transferMinutes(prev: Leg, next: Leg): number | null {
  const off = Date.parse(prev.arrival ?? '')
  const on = Date.parse(next.departure)
  if (!Number.isFinite(off) || !Number.isFinite(on) || on < off) return null
  return Math.round((on - off) / 60_000)
}
