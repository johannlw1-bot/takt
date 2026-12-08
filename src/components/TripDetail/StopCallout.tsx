import { useI18n } from '../../i18n/context'
import { localTime } from '../../lib/format'
import type { Stop } from '../../types/transit'
import { Icon } from '../Icon/Icon'

/** Tapped stop on the map: its name and time, in a pill under the top buttons. */
export function StopCallout({ stop, tz, onClose }: { stop: Stop; tz?: string; onClose: () => void }) {
  const { t } = useI18n()
  const times = [...new Set([stop.arrival, stop.departure].filter((x): x is string => !!x).map((iso) => localTime(iso, stop.tz ?? tz)))]
  return (
    <div className="trip-detail__callout" role="status">
      <span className="trip-detail__callout-name">{stop.name}</span>
      {times.length > 0 && <span className="trip-detail__callout-time">{times.join(' – ')}</span>}
      <button type="button" className="trip-detail__callout-close" onClick={onClose} aria-label={t('detail.closeStop')}>
        <Icon name="close" />
      </button>
    </div>
  )
}
