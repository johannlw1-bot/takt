import { useI18n } from '../../i18n/context'
import { formatDecimal, formatDistance, formatNumber, formatSignificant, formatTravelTime } from '../../lib/format'
import type { Summary } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import './PassportCard.css'

interface PassportCardProps {
  summary: Summary
  /** "All time" or the year, shown as the card's issue period. */
  periodLabel: string
  /** Card color: the accent by default, a mode color in a category detail. */
  color?: string
}

/** The hero of the passport: total distance, laps around the Earth and the key counts. */
export function PassportCard({ summary, periodLabel, color }: PassportCardProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const laps = summary.earthLaps
  // Small distances still show a non-zero share of a lap ("0.004×" instead of "0×").
  const lapsText = laps > 0 && laps < 0.01 ? formatSignificant(laps, locale) : formatDecimal(laps, locale, laps < 10 ? 2 : 1)
  const lapProgress = laps - Math.floor(laps)
  const time = formatTravelTime(summary.minutes, { days: t('unit.days'), hours: t('unit.hours'), minutes: t('unit.minutes') })
  const facts = [
    { label: t('passport.trips'), value: formatNumber(summary.trips, locale) },
    { label: t('passport.stations'), value: formatNumber(summary.stations, locale) },
    { label: t('passport.countries'), value: formatNumber(summary.countries, locale) },
    { label: t('passport.lines'), value: formatNumber(summary.lines, locale) },
    { label: t('passport.time'), value: summary.minutes > 0 ? time : '–', wide: true },
  ]

  return (
    <section className="passport-card" style={color ? ({ '--card-color': color } as React.CSSProperties) : undefined}>
      <div className="passport-card__top">
        <div className="passport-card__issuer">
          <span>{t('passport.card')}</span>
          <span className="passport-card__period">{periodLabel}</span>
        </div>
        <p className="passport-card__distance">{formatDistance(summary.km, units, locale)}</p>
        <p className="passport-card__laps">{t('passport.earthLaps').replace('{n}', lapsText)}</p>
        <div className="passport-card__lap-track" aria-hidden="true">
          <span style={{ width: `${Math.max(lapProgress * 100, 1.5)}%` }} />
        </div>
      </div>
      <dl className="passport-card__facts">
        {facts.map((f) => (
          <div key={f.label} className={f.wide ? 'passport-card__fact--wide' : undefined}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="passport-card__mrz" aria-hidden="true">
        {machineLine(summary, periodLabel)}
      </p>
    </section>
  )
}

/** Passport-style machine-readable line, e.g. "P<TAKT<<2026<<<24<<<12345<<<<<<<". Pure decoration. */
function machineLine(summary: Summary, period: string): string {
  const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, '<')
  const line = `P<TAKT<<${clean(period)}<<<${summary.trips}<<<${Math.round(summary.km)}<<<${summary.countries}`
  return line.padEnd(44, '<').slice(0, 44)
}
