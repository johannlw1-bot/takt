import { initialMemberSince } from '../lib/memberSince'
import { db } from './db'

/**
 * Store "member since" once: on the very first start (or after all data was deleted).
 * Idempotent, so it is safe to call on every start. Returns the stored value.
 */
export function ensureMemberSince(now = new Date()): Promise<string> {
  return db.transaction('rw', db.settings, db.trips, async () => {
    const row = await db.settings.get('memberSince')
    if (typeof row?.value === 'string' && row.value) return row.value
    const value = initialMemberSince(await db.trips.toArray(), now)
    await db.settings.put({ key: 'memberSince', value })
    return value
  })
}
