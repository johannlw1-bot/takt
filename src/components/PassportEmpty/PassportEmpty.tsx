import { useI18n } from '../../i18n/context'
import { Icon } from '../Icon/Icon'
import './PassportEmpty.css'

/** Shown while no real trip is saved (demo trips don't count). */
export function PassportEmpty({ onAddTrip }: { onAddTrip: () => void }) {
  const { t } = useI18n()
  return (
    <div className="passport-empty card">
      <span className="passport-empty__icon">
        <Icon name="passport" size={30} />
      </span>
      <h2 className="passport-empty__title">{t('passport.empty.title')}</h2>
      <p className="passport-empty__body">{t('passport.empty.body')}</p>
      <button type="button" className="btn btn--primary" onClick={onAddTrip}>
        {t('passport.empty.button')}
      </button>
    </div>
  )
}
