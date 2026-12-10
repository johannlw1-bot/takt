import { useI18n } from '../../i18n/context'
import { useSettings } from '../../settings/context'
import { LAB_EXPERIMENTS } from '../../settings/lab'
import { SegmentedControl } from '../SegmentedControl/SegmentedControl'

/** One on/off switch per experiment, with a short explanation. */
export function LabSection() {
  const { t } = useI18n()
  const { settings, updateSettings } = useSettings()
  return (
    <div className="settings__lab">
      {LAB_EXPERIMENTS.map((id) => (
        <div key={id} className="settings__lab-item">
          <p className="settings__lab-name">{t(`lab.${id}.name`)}</p>
          <p className="settings__hint">{t(`lab.${id}.body`)}</p>
          <SegmentedControl<'off' | 'on'>
            label={t(`lab.${id}.name`)}
            value={settings.lab[id] ? 'on' : 'off'}
            onChange={(v) => updateSettings({ lab: { ...settings.lab, [id]: v === 'on' } })}
            options={[
              { value: 'off', label: t('lab.off') },
              { value: 'on', label: t('lab.on') },
            ]}
          />
        </div>
      ))}
    </div>
  )
}
