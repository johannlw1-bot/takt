import { useCallback, useState } from 'react'
import { db } from '../db/db'
import { computeBadges, newlyEarned, type BadgeStatus } from '../lib/badges'

/**
 * Badges a just-saved trip unlocked: all trips with it vs. all trips without it, straight from
 * IndexedDB (so it does not depend on when the live queries refresh).
 */
export function useBadgeNotice() {
  const [fresh, setFresh] = useState<BadgeStatus[]>([])

  const checkSaved = useCallback(async (tripId: number) => {
    const [trips, stations] = await Promise.all([db.trips.toArray(), db.stations.toArray()])
    const index = new Map(stations.map((s) => [s.id, s]))
    const found = newlyEarned(computeBadges(trips.filter((t) => t.id !== tripId), index), computeBadges(trips, index))
    if (found.length) setFresh(found)
  }, [])

  const dismiss = useCallback(() => setFresh([]), [])
  return { fresh, checkSaved, dismiss }
}
