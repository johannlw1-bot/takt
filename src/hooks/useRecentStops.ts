import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../db/db'
import { recentStations } from '../lib/recentStops'
import { stationToCandidate } from '../providers/stops/localStops'
import type { StopCandidate } from '../providers/types'

/** Your recently used stations as search candidates (from IndexedDB, so also offline). */
export function useRecentStops(): StopCandidate[] {
  const trips = useLiveQuery(() => db.trips.toArray(), [])
  const stations = useLiveQuery(() => db.stations.toArray(), [])
  return useMemo(
    () => (trips && stations ? recentStations(trips, new Map(stations.map((s) => [s.id, s]))).map(stationToCandidate) : []),
    [trips, stations],
  )
}
