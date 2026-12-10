import { useI18n } from '../../i18n/context'
import { formatCo2, formatNumber } from '../../lib/format'
import './Co2Balance.css'

interface Co2BalanceProps {
  /** Estimated CO₂ (kg) of the rides, and of the same distances by car. */
  emittedKg: number
  carKg: number
}

/**
 * The CO₂ balance of a period: two thin bars, "by car" full width and "your trips" in proportion,
 * then what was saved. Clearly an estimate (factors: docs/co2.md).
 */
export function Co2Balance({ emittedKg, carKg }: Co2BalanceProps) {
  const { t, locale } = useI18n()
  if (carKg <= 0) return null
  // From the rounded figures shown above, so the subtraction adds up on screen (64 − 10 = 54).
  const saved = Math.max(0, Math.round(carKg) - Math.round(emittedKg))
  const share = Math.min(1, emittedKg / carKg)
  const rows = [
    { key: 'car', label: t('co2.byCar'), kg: carKg, width: 1 },
    { key: 'yours', label: t('co2.yours'), kg: emittedKg, width: share },
  ]
  return (
    <div className="co2-balance card">
      <ul className="co2-balance__rows">
        {rows.map((row) => (
          <li key={row.key} className={`co2-balance__row co2-balance__row--${row.key}`}>
            <span className="co2-balance__label">{row.label}</span>
            <span className="co2-balance__kg">{formatCo2(row.kg, locale)}</span>
            <span className="co2-balance__track" aria-hidden="true">
              <span style={{ width: `${Math.max(row.width * 100, 1.5)}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="co2-balance__saved">
        {t('co2.saved')
          .replace('{kg}', formatCo2(saved, locale))
          .replace('{percent}', formatNumber(Math.round((1 - share) * 100), locale))}
      </p>
      <p className="co2-balance__note">{t('co2.note')}</p>
    </div>
  )
}
