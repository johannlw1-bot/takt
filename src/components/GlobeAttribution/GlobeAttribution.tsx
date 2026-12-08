import { useI18n } from '../../i18n/context'
import { TransitousAttribution } from '../Attribution/TransitousAttribution'
import './GlobeAttribution.css'

/** Credits for what the globe shows: NASA imagery, Transitous/OSM route geometry. */
export function GlobeAttribution({ bottom }: { bottom: number }) {
  const { t } = useI18n()
  return (
    <p className="globe-attribution" style={{ bottom }}>
      {t('globe.imagery')}:{' '}
      <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank" rel="noopener">
        NASA
      </a>
      {' · '}
      <TransitousAttribution />
      {' · '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
        © OpenStreetMap
      </a>
    </p>
  )
}
