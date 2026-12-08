import { useI18n } from '../../i18n/context'
import { formatDistance, formatNumber } from '../../lib/format'
import type { CategoryTotal } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import { modeColorVar, type TransportMode } from '../../types/transit'
import { Icon } from '../Icon/Icon'
import './ModeBreakdown.css'

interface ModeBreakdownProps {
  categories: CategoryTotal[]
  onSelect: (mode: TransportMode) => void
}

/** Kilometers per transport mode as a list with thin bars (longest = full width). */
export function ModeBreakdown({ categories, onSelect }: ModeBreakdownProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  const max = Math.max(...categories.map((c) => c.km), 1)
  return (
    <ul className="mode-breakdown card">
      {categories.map((c) => (
        <li key={c.mode}>
          <button
            type="button"
            className="mode-breakdown__row"
            style={{ '--bar-mode': modeColorVar(c.mode) } as React.CSSProperties}
            onClick={() => onSelect(c.mode)}
          >
            <span className="mode-breakdown__name">
              <span className="mode-breakdown__dot" aria-hidden="true" />
              {t(`mode.${c.mode}`)}
              <span className="mode-breakdown__trips">
                {formatNumber(c.trips, locale)} {c.trips === 1 ? t('passport.trip') : t('passport.tripsUnit')}
              </span>
            </span>
            <span className="mode-breakdown__km">{formatDistance(c.km, units, locale)}</span>
            <span className="mode-breakdown__chevron">
              <Icon name="chevron" size={16} />
            </span>
            <span className="mode-breakdown__track" aria-hidden="true">
              <span style={{ width: `${Math.max((c.km / max) * 100, 2)}%` }} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
