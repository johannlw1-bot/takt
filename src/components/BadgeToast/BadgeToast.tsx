import { useEffect } from 'react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/en'
import type { BadgeStatus } from '../../lib/badges'
import { Badge } from '../Badge/Badge'
import { Icon } from '../Icon/Icon'
import './BadgeToast.css'

/** How long the notice stays (ms). */
const VISIBLE_MS = 7000

interface BadgeToastProps {
  /** Newly earned, first one shown large. */
  badges: BadgeStatus[]
  onShow: () => void
  onClose: () => void
}

/** After saving a trip: a calm notice that a badge was earned, the pin settling in. */
export function BadgeToast({ badges, onShow, onClose }: BadgeToastProps) {
  const { t } = useI18n()
  useEffect(() => {
    const timer = window.setTimeout(onClose, VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [onClose])
  const [first, ...more] = badges
  const names = [first, ...more].map((b) => t(`badge.${b.id}.name` as TranslationKey)).join(' · ')

  return (
    <div className="badge-toast" role="status">
      <button type="button" className="badge-toast__body" onClick={onShow}>
        <Badge status={first} size={56} className="badge-toast__pin" />
        <span className="badge-toast__text">
          <span className="badge-toast__eyebrow">{t('badge.new')}</span>
          <span className="badge-toast__name">{names}</span>
        </span>
        <span className="badge-toast__show">{t('badge.show')}</span>
      </button>
      <button type="button" className="badge-toast__close" onClick={onClose} aria-label={t('badge.dismiss')}>
        <Icon name="close" />
      </button>
    </div>
  )
}
