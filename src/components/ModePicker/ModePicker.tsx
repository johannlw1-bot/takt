import { useI18n } from '../../i18n/context'
import { modeColorVar, TRANSPORT_MODES, type TransportMode } from '../../types/transit'
import './ModePicker.css'

interface ModePickerProps {
  value: TransportMode
  onChange: (mode: TransportMode) => void
}

/** Radio group of the six transport categories, each with its color dot. */
export function ModePicker({ value, onChange }: ModePickerProps) {
  const { t } = useI18n()
  return (
    <fieldset className="mode-picker">
      <legend className="field-label">{t('add.mode')}</legend>
      <div className="mode-picker__options">
        {TRANSPORT_MODES.map((mode) => (
          <label
            key={mode}
            className="mode-picker__option"
            style={{ '--chip-mode': modeColorVar(mode) } as React.CSSProperties}
          >
            <input
              type="radio"
              name="mode"
              value={mode}
              checked={value === mode}
              onChange={() => onChange(mode)}
            />
            <span className="mode-picker__dot" aria-hidden="true" />
            {t(`mode.${mode}`)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
