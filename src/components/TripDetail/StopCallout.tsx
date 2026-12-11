import { useI18n } from '../../i18n/context'
import { localTime, monthYear } from '../../lib/format'
import { stopVisits } from '../../lib/stopVisits'
import type { Stop, Trip } from '../../types/transit'
import { Icon } from '../Icon/Icon'

interface StopCalloutProps {
  stop: Stop
  tz?: string
  /** All trips, to say how often the person has been here. */
  trips: Trip[]
  onClose: () => void
  /** "All trips" here: search the trip list for this stop. */
  onSearch?: (name: string) => void
}

/** Tapped stop on the map: its name and time, and how often you've been here, under the top buttons. */
export function StopCallout({ stop, tz, trips, onClose, onSearch }: StopCalloutProps) {
  const { t, locale } = useI18n()
  const times = [...new Set([stop.arrival, stop.departure].filter((x): x is string => !!x).map((iso) => localTime(iso, stop.tz ?? tz)))]
  const visits = stopVisits(trips, stop)
  return (
    <div className={`trip-detail__callout${visits ? ' trip-detail__callout--visits' : ''}`} role="status">
      <span className="trip-detail__callout-text">
        <span className="trip-detail__callout-line">
          <span className="trip-detail__callout-name">{stop.name}</span>
          {times.length > 0 && <span className="trip-detail__callout-time">{times.join(' – ')}</span>}
        </span>
        {visits && (
          <span className="trip-detail__callout-visits">
            {visits.count === 1
              ? t('detail.stopOnce')
              : t('detail.stopVisits')
                  .replace('{count}', String(visits.count))
                  .replace('{first}', monthYear(visits.first, locale, stop.tz ?? tz))}
            {visits.count > 1 && onSearch && (
              <>
                {' · '}
                <button type="button" className="trip-detail__callout-link" onClick={() => onSearch(stop.name)}>
                  {t('detail.stopAll')}
                </button>
              </>
            )}
          </span>
        )}
      </span>
      <button type="button" className="trip-detail__callout-close" onClick={onClose} aria-label={t('detail.closeStop')}>
        <Icon name="close" />
      </button>
    </div>
  )
}
