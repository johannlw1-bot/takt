import { useI18n } from '../../i18n/context'
import { duration, formatDistance, localDate } from '../../lib/format'
import type { StationIndex, Stats } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import { HighlightCard } from '../HighlightCard/HighlightCard'
import { LinePlate } from '../LinePlate/LinePlate'
import './PassportHighlights.css'

interface PassportHighlightsProps {
  stats: Stats
  stations: StationIndex
  onOpenTrip: (tripId: number) => void
}

/** Longest trip, most ridden route and most visited station. */
export function PassportHighlights({ stats, stations, onOpenTrip }: PassportHighlightsProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const name = (id: string) => stations.get(id)?.name ?? id
  const times = (n: number) => t('passport.times').replace('{n}', String(n))
  const { longest, topRoute, topStation } = stats

  const longestFirst = longest?.legs[0]
  const longestLast = longest?.legs[longest.legs.length - 1]
  const longestLine = longest?.legs.find((l) => l.line)

  return (
    <div className="passport-highlights">
      {longest && longestFirst && longestLast && (
        <HighlightCard
          label={t('passport.longest')}
          onClick={longest.trip.id != null ? () => onOpenTrip(longest.trip.id!) : undefined}
          detail={[
            formatDistance(longest.km, units, locale),
            longestLast.arrival && duration(longestFirst.departure, longestLast.arrival),
            localDate(longestFirst.departure, locale, stations.get(longestFirst.fromId)?.tz),
          ]
            .filter(Boolean)
            .join(' · ')}
        >
          {longestLine?.line && <LinePlate mode={longestLine.mode} line={longestLine.line} />}
          <span>
            {name(longestFirst.fromId)} → {name(longestLast.toId)}
          </span>
        </HighlightCard>
      )}
      {topRoute && topRoute.count > 1 && (
        <HighlightCard label={t('passport.topRoute')} detail={times(topRoute.count)}>
          <span>
            {name(topRoute.fromId)} ⇄ {name(topRoute.toId)}
          </span>
        </HighlightCard>
      )}
      {topStation && (
        <HighlightCard
          label={t('passport.topStation')}
          detail={[times(topStation.visits), topStation.station.country?.toUpperCase()].filter(Boolean).join(' · ')}
        >
          <span>{topStation.station.name}</span>
        </HighlightCard>
      )}
    </div>
  )
}
