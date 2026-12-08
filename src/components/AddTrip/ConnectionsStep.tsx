import type { MotisItinerary } from '../../api/transitous'
import type { ConnectionStatus } from '../../hooks/useConnections'
import { useI18n } from '../../i18n/context'
import { ConnectionBoard } from '../ConnectionBoard/ConnectionBoard'

interface ConnectionsStepProps {
  itineraries: MotisItinerary[]
  status: ConnectionStatus
  hasMore: boolean
  selected: number | null
  onSelect: (index: number) => void
  onLater: () => void
  onSave: () => void
  onManual: () => void
}

/** Step 2: pick the connection you took. */
export function ConnectionsStep(props: ConnectionsStepProps) {
  const { itineraries, status, hasMore, selected, onSelect, onLater, onSave, onManual } = props
  const { t } = useI18n()
  const loading = status === 'loading'

  return (
    <div className="add-trip__form">
      <h3 className="add-trip__subtitle">{t('add.connections')}</h3>
      {itineraries.length > 0 && <ConnectionBoard itineraries={itineraries} selected={selected} onSelect={onSelect} />}
      {loading && <p className="add-trip__status">{t('add.searching')}</p>}
      {status === 'offline' && <p className="add-trip__status">{t('add.offline')}</p>}
      {status === 'error' && <p className="add-trip__status">{t('add.error')}</p>}
      {status === 'done' && itineraries.length === 0 && <p className="add-trip__status">{t('add.noConnections')}</p>}
      {hasMore && itineraries.length > 0 && !loading && (
        <button type="button" className="btn btn--ghost" onClick={onLater}>
          {t('add.later')}
        </button>
      )}
      <button type="button" className="btn btn--link" onClick={onManual}>
        {t('add.manual')}
      </button>
      <div className="add-trip__footer">
        <button type="button" className="btn btn--primary" disabled={selected == null} onClick={onSave}>
          {t('add.save')}
        </button>
      </div>
    </div>
  )
}
