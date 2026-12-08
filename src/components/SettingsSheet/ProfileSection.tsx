import { useState } from 'react'
import { useI18n } from '../../i18n/context'
import { useSettings } from '../../settings/context'

/** Name (for the greeting and the profile) and home town. Saved as you type. */
export function ProfileSection() {
  const { t } = useI18n()
  const { settings, updateSettings } = useSettings()
  // Local state keeps the cursor steady while IndexedDB catches up.
  const [name, setName] = useState(settings.name)
  const [home, setHome] = useState(settings.home)

  return (
    <div className="settings__fields">
      <label className="field">
        <span className="field-label">{t('settings.profile.name')}</span>
        <input
          className="field-input"
          type="text"
          autoComplete="given-name"
          maxLength={40}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            updateSettings({ name: e.target.value })
          }}
        />
      </label>
      <label className="field">
        <span className="field-label">{t('settings.profile.home')}</span>
        <input
          className="field-input"
          type="text"
          autoComplete="address-level2"
          maxLength={60}
          value={home}
          onChange={(e) => {
            setHome(e.target.value)
            updateSettings({ home: e.target.value })
          }}
        />
      </label>
    </div>
  )
}
