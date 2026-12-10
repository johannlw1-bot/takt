import { useI18n } from '../../i18n/context'
import type { First } from '../../lib/firsts'
import { countryName, localDateLong, stationPlace } from '../../lib/format'
import { Icon } from '../Icon/Icon'
import './FirstTimes.css'

/** "Erste Male": a quiet timeline of first times, oldest at the top, a thin rule linking them. */
export function FirstTimes({ firsts }: { firsts: First[] }) {
  const { t, locale } = useI18n()
  return (
    <ol className="first-times card">
      {firsts.map((f, i) => {
        const title =
          f.kind === 'trip'
            ? t('firsts.trip')
            : f.kind === 'mode'
              ? t('firsts.mode').replace('{mode}', t(`mode.${f.mode}`))
              : t('firsts.country').replace('{country}', countryName(f.country, locale))
        const place = f.station ? stationPlace(f.station) : ''
        return (
          <li key={i} className="first-times__item">
            <span className="first-times__icon" aria-hidden="true">
              <Icon name={f.kind === 'mode' ? f.mode : f.kind === 'trip' ? 'trips' : 'passport'} size={18} />
            </span>
            <span className="first-times__text">
              <span className="first-times__title">{title}</span>
              <span className="first-times__meta">{[place, localDateLong(f.at, locale, f.station?.tz)].filter(Boolean).join(' · ')}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
