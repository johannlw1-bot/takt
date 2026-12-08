import { useI18n } from '../../i18n/context'
import { formatDistance, formatNumber } from '../../lib/format'
import type { CategoryTotal } from '../../lib/stats'
import { useSettings } from '../../settings/context'
import { modeColorVar, type TransportMode } from '../../types/transit'
import './CategoryTiles.css'

interface CategoryTilesProps {
  categories: CategoryTotal[]
  onSelect: (mode: TransportMode) => void
}

/** One tile per category with trips: distance and trip count in the category color. */
export function CategoryTiles({ categories, onSelect }: CategoryTilesProps) {
  const { t, locale } = useI18n()
  const { units } = useSettings().settings
  return (
    <ul className="category-tiles">
      {categories.map((c) => (
        <li key={c.mode}>
          <button
            type="button"
            className="category-tile"
            style={{ '--tile-mode': modeColorVar(c.mode) } as React.CSSProperties}
            onClick={() => onSelect(c.mode)}
          >
            <span className="category-tile__name">
              <span className="category-tile__dot" aria-hidden="true" />
              {t(`mode.${c.mode}`)}
            </span>
            <span className="category-tile__km">{formatDistance(c.km, units, locale)}</span>
            <span className="category-tile__trips">
              {formatNumber(c.trips, locale)} {c.trips === 1 ? t('passport.trip') : t('passport.tripsUnit')}
            </span>
            <span className="category-tile__chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
