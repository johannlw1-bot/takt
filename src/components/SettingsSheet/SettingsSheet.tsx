import { useEffect, useRef, type ReactNode } from 'react'
import { useI18n } from '../../i18n/context'
import { useSettings } from '../../settings/context'
import type { Appearance, GlobeLighting, LanguageSetting, Units } from '../../settings/settings'
import { Icon } from '../Icon/Icon'
import { SegmentedControl } from '../SegmentedControl/SegmentedControl'
import { AboutSection } from './AboutSection'
import { DataSection } from './DataSection'
import { ProfileSection } from './ProfileSection'
import './SettingsSheet.css'

interface SettingsSheetProps {
  onClose: () => void
  /** Called after all data was deleted. */
  onDataCleared: () => void
}

/** Modal sheet with all settings. Built on <dialog> (focus trap and Esc for free). */
export function SettingsSheet({ onClose, onDataCleared }: SettingsSheetProps) {
  const { t } = useI18n()
  const { settings, updateSettings } = useSettings()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="settings"
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // A tap on the backdrop (outside the sheet) closes it.
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <header className="settings__header">
        <h2 id="settings-title" className="settings__title">{t('settings.title')}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t('settings.done')} title={t('settings.done')}>
          <Icon name="close" />
        </button>
      </header>
      <div className="settings__body">
        <Section title={t('settings.profile')}>
          <ProfileSection />
        </Section>
        <Section title={t('settings.language')}>
          <SegmentedControl<LanguageSetting>
            label={t('settings.language')}
            value={settings.language}
            onChange={(language) => updateSettings({ language })}
            options={[
              { value: 'system', label: t('settings.language.system') },
              { value: 'de', label: t('settings.language.de') },
              { value: 'en', label: t('settings.language.en') },
            ]}
          />
        </Section>
        <Section title={t('settings.appearance')}>
          <SegmentedControl<Appearance>
            label={t('settings.appearance')}
            value={settings.appearance}
            onChange={(appearance) => updateSettings({ appearance })}
            options={[
              { value: 'system', label: t('settings.appearance.system') },
              { value: 'light', label: t('settings.appearance.light') },
              { value: 'dark', label: t('settings.appearance.dark') },
            ]}
          />
        </Section>
        <Section title={t('settings.units')}>
          <SegmentedControl<Units>
            label={t('settings.units')}
            value={settings.units}
            onChange={(units) => updateSettings({ units })}
            options={[
              { value: 'km', label: t('settings.units.km') },
              { value: 'mi', label: t('settings.units.mi') },
            ]}
          />
        </Section>
        <Section title={t('settings.globe')} hint={t('settings.globe.hint')}>
          <SegmentedControl<GlobeLighting>
            label={t('settings.globe')}
            value={settings.globeLighting}
            onChange={(globeLighting) => updateSettings({ globeLighting })}
            options={[
              { value: 'realtime', label: t('settings.globe.realtime') },
              { value: 'day', label: t('settings.globe.day') },
            ]}
          />
        </Section>
        <Section title={t('settings.data')} hint={t('settings.data.privacy')}>
          <DataSection onCleared={onDataCleared} />
        </Section>
        <Section title={t('settings.about')}>
          <AboutSection />
        </Section>
      </div>
    </dialog>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="settings__section">
      <h3 className="settings__section-title">{title}</h3>
      {children}
      {hint && <p className="settings__hint">{hint}</p>}
    </section>
  )
}
