import { useI18n } from '../../i18n/context'
import { dateLocale } from '../../lib/format'
import './WeekdayChart.css'

/** 2024-01-01 was a Monday: Jan 1–7 give the weekday names, Monday first. */
const MONDAY_FIRST = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)))

/** Trips per weekday as seven small bars; the busiest day is highlighted. */
export function WeekdayChart({ counts }: { counts: number[] }) {
  const { locale } = useI18n()
  const short = new Intl.DateTimeFormat(dateLocale(locale), { weekday: 'short', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(dateLocale(locale), { weekday: 'long', timeZone: 'UTC' })
  const max = Math.max(...counts, 1)
  return (
    <ol className="weekday-chart">
      {counts.map((count, i) => (
        <li
          key={i}
          className={`weekday-chart__day${count === max && count > 0 ? ' weekday-chart__day--top' : ''}`}
          aria-label={`${long.format(MONDAY_FIRST[i])}: ${count}`}
        >
          <span className="weekday-chart__column" aria-hidden="true">
            <span className="weekday-chart__count">{count || ''}</span>
            <span className="weekday-chart__bar" style={{ height: `${(count / max) * 100}%` }} />
          </span>
          <span className="weekday-chart__label" aria-hidden="true">
            {short.format(MONDAY_FIRST[i]).replace('.', '').slice(0, 2)}
          </span>
        </li>
      ))}
    </ol>
  )
}
