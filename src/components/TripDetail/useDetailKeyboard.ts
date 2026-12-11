import { useEffect, useRef, useState } from 'react'

/**
 * Keyboard and focus for the full-screen trip detail: focus starts on the back button, Escape
 * closes a picked stop first and then the detail (not while a dialog is open on top), and on
 * leaving, focus returns to whatever opened the detail (the trip row).
 */
export function useDetailKeyboard(onBack: () => void, onCloseStop?: () => void) {
  const backRef = useRef<HTMLButtonElement>(null)
  // Read while rendering the first time: the row that was tapped or pressed still has focus.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))

  useEffect(() => {
    backRef.current?.focus({ preventScroll: true })
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [opener])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return
      if (onCloseStop) onCloseStop()
      else onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack, onCloseStop])

  return backRef
}
