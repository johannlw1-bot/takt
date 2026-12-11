import { useI18n } from '../../i18n/context'
import type { CountryCount } from '../../lib/countryCounts'
import { countryName, formatNumber } from '../../lib/format'
import './CountryList.css'

/** The countries you've been to by train, bus or boat, with how many trips touched each. */
export function CountryList({ countries }: { countries: CountryCount[] }) {
  const { t, locale } = useI18n()
  return (
    <ul className="country-list card">
      {countries.map((c) => (
        <li key={c.code} className="country-list__item">
          <span className="country-list__name">{countryName(c.code, locale)}</span>
          <span className="country-list__count">
            {t(c.trips === 1 ? 'countries.trips.one' : 'countries.trips.other').replace('{count}', formatNumber(c.trips, locale))}
          </span>
        </li>
      ))}
    </ul>
  )
}
