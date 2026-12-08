import { useI18n } from '../../i18n/context'
import { AddTripButton } from '../AddTrip/AddTripButton'
import './PassportEmpty.css'

/** Shown while no real trip is saved (demo trips don't count). */
export function PassportEmpty({ onAddTrip }: { onAddTrip: () => void }) {
  const { t } = useI18n()
  return (
    <div className="passport-empty">
      <div className="passport-empty__stamp" aria-hidden="true">
        <span>takt</span>
        <span className="passport-empty__stamp-line">· · · · ·</span>
        <span>0 km</span>
      </div>
      <h2 className="passport-empty__title">{t('passport.empty.title')}</h2>
      <p className="passport-empty__body">{t('passport.empty.body')}</p>
      <AddTripButton onClick={onAddTrip} label={t('passport.empty.button')} />
    </div>
  )
}
