import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/en'
import { Icon, type IconName } from '../Icon/Icon'
import './TabBar.css'

export type Tab = 'trips' | 'passport' | 'friends' | 'profile'

interface TabDef {
  id: Tab
  label: TranslationKey
  icon: IconName
  /** Defined but not shown yet (Friends comes later). */
  hidden?: boolean
}

const TABS: TabDef[] = [
  { id: 'trips', label: 'tabs.trips', icon: 'trips' },
  { id: 'passport', label: 'tabs.passport', icon: 'passport' },
  { id: 'friends', label: 'tabs.friends', icon: 'friends', hidden: true },
  { id: 'profile', label: 'tabs.profile', icon: 'profile' },
]

interface TabBarProps {
  active: Tab
  onChange: (tab: Tab) => void
}

/** Floating pill at the bottom with round icon tabs; the active one is filled in the text color. */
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
          aria-label={t(tab.label)}
          title={t(tab.label)}
          onClick={() => onChange(tab.id)}
        >
          <Icon name={tab.icon} />
        </button>
      ))}
    </nav>
  )
}
