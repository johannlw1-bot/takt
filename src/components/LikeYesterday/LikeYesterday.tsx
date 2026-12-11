import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { localTime, shortStationName } from '../../lib/format'
import { likeYesterday } from '../../lib/likeYesterday'
import type { Station, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import './LikeYesterday.css'

interface LikeYesterdayProps {
  trips: Trip[]
  stations: Map<string, Station>
  onLog: (trip: Trip) => void
}

/** "Like yesterday: Villach → Wien, 07:43": the same route as at this time yesterday, in one tap. */
export function LikeYesterday({ trips, stations, onLog }: LikeYesterdayProps) {
  const { t } = useI18n()
  const [now] = useState(() => new Date())
  const trip = likeYesterday(trips, now)
  const origin = trip && stations.get(trip.originId)
  const destination = trip && stations.get(trip.destinationId)
  if (!trip || !origin || !destination) return null
  return (
    <button type="button" className="like-yesterday" onClick={() => onLog(trip)}>
      <Icon name={trip.mode} size={18} />
      <span className="like-yesterday__text">
        {t('home.likeYesterday')
          .replace('{route}', `${shortStationName(origin.name)} → ${shortStationName(destination.name)}`)
          .replace('{time}', localTime(trip.departure, origin.tz))}
      </span>
    </button>
  )
}
