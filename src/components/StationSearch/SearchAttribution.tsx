import { TRANSITOUS_SOURCES_URL } from '../../api/transitous'
import { useI18n } from '../../i18n/context'
import { PHOTON_URL } from '../../providers/stops/photonStops'

/** Where stop suggestions come from: Transitous and Photon on OpenStreetMap data. */
export function SearchAttribution() {
  const { t } = useI18n()
  return (
    <span>
      {t('add.searchSources')}{' '}
      <a href={TRANSITOUS_SOURCES_URL} target="_blank" rel="noopener">
        Transitous
      </a>
      ,{' '}
      <a href={PHOTON_URL} target="_blank" rel="noopener">
        Photon
      </a>{' '}
      ·{' '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
        © OpenStreetMap
      </a>
    </span>
  )
}
