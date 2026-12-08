import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/en'
import './TabBar.css'

export type Tab = 'trips' | 'passport' | 'friends'

interface TabDef {
  id: Tab
  label: TranslationKey
  icon: ReactNode
  /** Defined but not shown yet (Friends comes later). */
  hidden?: boolean
}

const TABS: TabDef[] = [
  { id: 'trips', label: 'tabs.trips', icon: <GlobeIcon /> },
  { id: 'passport', label: 'tabs.passport', icon: <PassportIcon /> },
  { id: 'friends', label: 'tabs.friends', icon: <FriendsIcon />, hidden: true },
]

interface TabBarProps {
  active: Tab
  onChange: (tab: Tab) => void
}

/** Slim bottom navigation between the main areas. */
export function TabBar({ active, onChange }: TabBarProps) {
  const { t } = useI18n()
  return (
    <nav className="tab-bar" aria-label={t('tabs.label')}>
      {TABS.filter((tab) => !tab.hidden).map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={`tab-bar__tab${tab.id === active ? ' tab-bar__tab--active' : ''}`}
          aria-current={tab.id === active ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
        >
          {tab.icon}
          <span className="tab-bar__label">{t(tab.label)}</span>
        </button>
      ))}
    </nav>
  )
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

function GlobeIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </Icon>
  )
}

function PassportIcon() {
  return (
    <Icon>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <circle cx="12" cy="10" r="3.2" />
      <path d="M9 16.5h6" />
    </Icon>
  )
}

function FriendsIcon() {
  return (
    <Icon>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.6c1.6.7 2.7 2.2 3 4.4" />
    </Icon>
  )
}
