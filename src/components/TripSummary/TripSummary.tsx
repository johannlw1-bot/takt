import { useI18n } from '../../i18n/context'
import { formatCo2, formatDistance, formatMinutes, lineLabel, localDateLong, localTime, shortStationName } from '../../lib/format'
import { operatorName } from '../../lib/operators'
import { tripFigures } from '../../lib/tripFigures'
import { useSettings } from '../../settings/context'
import type { Station, Trip } from '../../types/transit'
import { LinePlate } from '../LinePlate/LinePlate'
import { StatsRow } from '../StatsRow/StatsRow'
import './TripSummary.css'

interface TripSummaryProps {
  trip: Trip
  stations: Map<string, Station>
}

/** Top of the trip sheet: line, operator, "A → B", date and time (always), key figures. */
export function TripSummary({ trip, stations }: TripSummaryProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const origin = stations.get(trip.originId)
  const destination = stations.get(trip.destinationId)
  // Date and both times in the time zone of where the trip starts.
  const tz = origin?.tz
  const times = [localTime(trip.departure, tz), trip.arrival && localTime(trip.arrival, tz)].filter(Boolean).join(' – ')
  const { km, co2Kg: co2, minutes } = tripFigures(trip, stations)
  const operators = [...new Set(trip.legs.flatMap((l) => (l.operator ? [operatorName(l.operator)] : [])))].join(' · ')

  return (
    <div className="trip-summary">
      <div className="trip-summary__lines">
        {trip.legs.map((leg, i) => (
          <LinePlate key={i} mode={leg.mode} line={leg.line ? lineLabel(leg.line, t(`mode.${leg.mode}`)) : t(`mode.${leg.mode}`)} />
        ))}
        {operators && <span className="trip-summary__operator">{operators}</span>}
      </div>
      <h2 className="trip-summary__title">
        {shortStationName(origin?.name ?? '?')} → {shortStationName(destination?.name ?? '?')}
      </h2>
      <p className="trip-summary__when">
        {localDateLong(trip.departure, locale, tz)} · {times}
      </p>
      {trip.note && <p className="trip-summary__note">{trip.note}</p>}
      <StatsRow
        items={[
          { label: t('detail.distance'), value: formatDistance(km, units, locale) },
          { label: t('detail.duration'), value: minutes > 0 ? formatMinutes(minutes, { hours: t('unit.hours'), minutes: t('unit.minutes') }) : '–' },
          { label: t('profile.co2'), value: formatCo2(co2, locale) },
        ]}
      />
    </div>
  )
}
