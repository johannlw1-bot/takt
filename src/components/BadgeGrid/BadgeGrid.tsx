import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/en'
import type { BadgeStatus } from '../../lib/badges'
import { formatNumber, localDate } from '../../lib/format'
import { Badge } from '../Badge/Badge'
import './BadgeGrid.css'

/** All badges in three columns: earned ones with their date, locked ones with progress or goal. */
export function BadgeGrid({ badges }: { badges: BadgeStatus[] }) {
  const { t, locale } = useI18n()
  return (
    <ul className="badge-grid">
      {badges.map((b) => {
        const goal = t(`badge.${b.id}.goal` as TranslationKey)
        let meta = goal
        if (b.earnedAt) meta = localDate(b.earnedAt, locale)
        else if (b.progress) {
          meta = t('badge.progress')
            .replace('{current}', formatNumber(b.progress.current, locale))
            .replace('{total}', formatNumber(b.progress.total, locale))
          if (b.id.startsWith('km-')) meta += ' km'
        }
        return (
          <li key={b.id} className={`badge-grid__item${b.earnedAt ? '' : ' badge-grid__item--locked'}`} title={goal}>
            <Badge status={b} size={84} />
            <span className="badge-grid__name">{t(`badge.${b.id}.name` as TranslationKey)}</span>
            <span className="badge-grid__meta">{meta}</span>
          </li>
        )
      })}
    </ul>
  )
}
