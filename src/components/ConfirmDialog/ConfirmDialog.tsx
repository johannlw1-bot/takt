import { useEffect, useRef } from 'react'
import './ConfirmDialog.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  /** 'danger' (default) for deleting, 'primary' for a harmless confirmation. */
  tone?: 'danger' | 'primary'
}

/** Modal confirmation built on the native <dialog> (focus trap and Esc for free). */
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel, tone = 'danger' }: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="confirm-dialog" onCancel={onCancel} aria-labelledby="confirm-title">
      <h2 id="confirm-title" className="confirm-dialog__title">{title}</h2>
      <p className="confirm-dialog__body">{body}</p>
      <div className="confirm-dialog__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} autoFocus>
          {cancelLabel}
        </button>
        <button type="button" className={`btn btn--${tone}`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
