import { useI18n } from '../../i18n/context'
import type { Period } from '../../lib/stats'
import './PeriodFilter.css'

interface PeriodFilterProps {
  /** Years with trips, newest first. */
  years: number[]
  value: Period
  onChange: (period: Period) => void
  /** Line under the chips, e.g. the real span of "All time" ("Seit 14. März 2026"). */
  caption?: string
}

/** "All time" plus one chip per year, in a horizontally scrolling row. */
export function PeriodFilter({ years, value, onChange, caption }: PeriodFilterProps) {
  const { t } = useI18n()
  const options: Period[] = ['all', ...years]
  return (
    <fieldset className="period-filter">
      <legend className="period-filter__legend">{t('passport.period')}</legend>
      <div className="period-filter__options">
        {options.map((period) => (
          <label key={period} className="period-filter__option">
            <input
              type="radio"
              name="passport-period"
              checked={value === period}
              onChange={() => onChange(period)}
            />
            {period === 'all' ? t('passport.allTime') : period}
          </label>
        ))}
      </div>
      {caption && <p className="period-filter__caption">{caption}</p>}
    </fieldset>
  )
}
