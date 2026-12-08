import { useI18n } from '../../i18n/context'
import { Icon } from '../Icon/Icon'
import './HomeActions.css'

interface HomeActionsProps {
  /** "I'm riding now": find the connection departing around now. */
  onRideNow: () => void
  /** "+": log a trip that already happened. */
  onLogPast: () => void
}

export function HomeActions({ onRideNow, onLogPast }: HomeActionsProps) {
  const { t } = useI18n()
  return (
    <div className="home-actions">
      <button type="button" className="btn btn--primary home-actions__main" onClick={onRideNow}>
        {t('home.rideNow')}
      </button>
      <button type="button" className="icon-btn icon-btn--lg icon-btn--filled" onClick={onLogPast} aria-label={t('home.logPast')} title={t('home.logPast')}>
        <Icon name="plus" />
      </button>
    </div>
  )
}
