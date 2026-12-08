import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { initials } from '../../lib/format'
import { Icon } from '../Icon/Icon'
import './ProfileCard.css'

interface ProfileCardProps {
  name: string
  home: string
  /** Quiet lines under the name ("Dabei seit Dezember 2026"). */
  since?: string[]
  /** Figures under the name. */
  children: ReactNode
  onEdit: () => void
}

/** Avatar (initials), name and home town, with the key figures. */
export function ProfileCard({ name, home, since = [], children, onEdit }: ProfileCardProps) {
  const { t } = useI18n()
  const hasName = name.trim().length > 0
  return (
    <section className="profile-card card">
      <span className="profile-card__avatar" aria-hidden="true">
        {hasName ? initials(name) : <Icon name="profile" size={30} />}
      </span>
      {hasName ? (
        <h2 className="profile-card__name">{name.trim()}</h2>
      ) : (
        <button type="button" className="btn btn--link profile-card__add" onClick={onEdit}>
          {t('profile.addName')}
        </button>
      )}
      {home.trim() && <p className="profile-card__home">{home.trim()}</p>}
      {since.length > 0 && <p className="profile-card__since">{since.join(' · ')}</p>}
      <div className="profile-card__facts">{children}</div>
    </section>
  )
}
