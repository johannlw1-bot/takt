import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { lineLabel, shortStationName } from '../../lib/format'
import { stopsOf } from '../../lib/stops'
import { TIGHT_MIN, transferMinutes } from '../../lib/transfers'
import type { Station, Trip } from '../../types/transit'
import { BottomSheet } from '../BottomSheet/BottomSheet'
import { LinePlate } from '../LinePlate/LinePlate'
import { StopList } from '../StopList/StopList'
import { TripDetailsAction } from '../TripDetailsAction/TripDetailsAction'
import { TripSummary } from '../TripSummary/TripSummary'
import './TripSheet.css'

interface TripSheetProps {
  trip: Trip
  stations: Map<string, Station>
  peekHeight: number
  /** Log the way back (missing for demo trips). */
  onReturn?: () => void
}

/** The sheet over the detail map: summary on top, then the stops of every leg. */
export function TripSheet({ trip, stations, peekHeight, onReturn }: TripSheetProps) {
  const { t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const tz = stations.get(trip.originId)?.tz
  const multi = trip.legs.length > 1

  return (
    <BottomSheet
      peekHeight={peekHeight}
      expanded={expanded}
      onExpandedChange={setExpanded}
      toggleLabel={t(expanded ? 'detail.collapse' : 'detail.expand')}
      header={<TripSummary trip={trip} stations={stations} />}
    >
      <TripDetailsAction trip={trip} stations={stations} />
      {trip.legs.map((leg, i) => {
        const stops = stopsOf(leg, stations)
        const change = i > 0 ? transferMinutes(trip.legs[i - 1], leg) : null
        return (
          <section key={i} className="trip-sheet__leg">
            {i > 0 && (
              <p className={`trip-sheet__transfer${change != null && change < TIGHT_MIN ? ' trip-sheet__transfer--tight' : ''}`}>
                {t(change == null ? 'detail.transfer' : change < TIGHT_MIN ? 'detail.transferTight' : 'detail.transferTime')
                  .replace('{station}', shortStationName(stations.get(leg.fromId)?.name ?? ''))
                  .replace('{min}', String(change))}
              </p>
            )}
            {multi && (
              <h3 className="trip-sheet__leg-title">
                <LinePlate mode={leg.mode} line={leg.line ? lineLabel(leg.line, t(`mode.${leg.mode}`)) : t(`mode.${leg.mode}`)} />
                {leg.headsign && <span className="trip-sheet__headsign">→ {leg.headsign}</span>}
              </h3>
            )}
            <StopList stops={stops} tz={tz} />
          </section>
        )
      })}
      {onReturn && (
        <button type="button" className="btn btn--secondary trip-sheet__return" onClick={onReturn}>
          {t('detail.logReturn')}
        </button>
      )}
    </BottomSheet>
  )
}
