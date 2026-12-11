import type { MotisItinerary } from '../../api/transitous'
import type { ConnectionStatus } from '../../hooks/useConnections'
import { useI18n } from '../../i18n/context'
import { dayMonthYear } from '../../lib/format'
import { ConnectionBoard } from '../ConnectionBoard/ConnectionBoard'
import { NoConnections } from './NoConnections'

interface ConnectionsStepProps {
  itineraries: MotisItinerary[]
  status: ConnectionStatus
  earlier?: string
  later?: string
  window?: { from: string; to: string }
  /** Asked-for day and time zone: connections on other days show their date. */
  date: string
  tz?: string
  arriveBy: boolean
  selected: number | null
  onSelect: (index: number) => void
  onEarlier: () => void
  onLater: () => void
  onSave: () => void
  onManual: () => void
}

/** Step 2: pick the connection you took, or enter the trip yourself. */
export function ConnectionsStep(props: ConnectionsStepProps) {
  const { itineraries, status, earlier, later, window, date, tz, arriveBy, selected, onSelect, onEarlier, onLater, onSave, onManual } = props
  const { t, locale } = useI18n()
  const loading = status === 'loading'
  // Nothing to choose from: say why (no timetable, offline, timetable down) and offer entering it yourself.
  const trouble = (status === 'offline' || status === 'error') && itineraries.length === 0
  const empty = status === 'none' || status === 'outside-window' || trouble

  return (
    <div className="add-trip__form">
      <h3 className="add-trip__subtitle">
        {t(arriveBy ? 'add.arrivalsOn' : 'add.connectionsOn').replace('{date}', dayMonthYear(`${date}T12:00:00Z`, locale, 'UTC'))}
      </h3>
      {earlier && itineraries.length > 0 && (
        <button type="button" className="btn btn--ghost" onClick={onEarlier} disabled={loading}>
          {t('add.earlier')}
        </button>
      )}
      {itineraries.length > 0 && <ConnectionBoard itineraries={itineraries} selected={selected} onSelect={onSelect} date={date} tz={tz} arriveBy={arriveBy} />}
      {loading && <p className="add-trip__status">{t('add.searching')}</p>}
      {!trouble && status === 'offline' && <p className="add-trip__status">{t('add.connectionsOffline')}</p>}
      {!trouble && status === 'error' && <p className="add-trip__status">{t('add.connectionsError')}</p>}
      {empty && (
        <NoConnections
          window={status === 'outside-window' ? (window ?? { from: '', to: '' }) : undefined}
          trouble={trouble ? (status as 'offline' | 'error') : undefined}
          date={date}
          onManual={onManual}
        />
      )}
      {later && itineraries.length > 0 && (
        <button type="button" className="btn btn--ghost" onClick={onLater} disabled={loading}>
          {t('add.laterShort')}
        </button>
      )}
      {!empty && (
        <button type="button" className="btn btn--link" onClick={onManual}>
          {t('add.manual')}
        </button>
      )}
      {!empty && (
        <div className="add-trip__footer">
          <button type="button" className="btn btn--primary" disabled={selected == null} onClick={onSave}>
            {t('add.save')}
          </button>
        </div>
      )}
    </div>
  )
}
