import { useI18n } from '../../i18n/context'
import './AddTripButton.css'

/** Primary action: a pill filled in the text color. */
export function AddTripButton({ onClick, label }: { onClick: () => void; label?: string }) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      className="add-trip-button"
      onClick={(e) => {
        // Don't let the tap bubble up and toggle the bottom sheet.
        e.stopPropagation()
        onClick()
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <span aria-hidden="true" className="add-trip-button__plus">+</span>
      {label ?? t('add.button')}
    </button>
  )
}
