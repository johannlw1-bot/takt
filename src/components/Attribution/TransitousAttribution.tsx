import { TRANSITOUS_SOURCES_URL } from '../../api/transitous'
import { useI18n } from '../../i18n/context'
import './TransitousAttribution.css'

/** Required by the Transitous usage policy wherever routing results are shown. */
export function TransitousAttribution() {
  const { t } = useI18n()
  return (
    <a className="transitous-attribution" href={TRANSITOUS_SOURCES_URL} target="_blank" rel="noopener">
      {t('add.attribution')}
    </a>
  )
}
