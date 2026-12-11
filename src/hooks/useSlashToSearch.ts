import { useEffect, type RefObject } from 'react'

/**
 * "/" on a keyboard jumps to the search, as on many sites: only while `anchor` is on the visible page,
 * nothing is being typed and no dialog is open.
 */
export function useSlashToSearch(anchor: RefObject<HTMLElement | null>, open: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return
      const el = anchor.current
      if (!el || el.closest('.page--hidden')) return
      e.preventDefault()
      open()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [anchor, open])
}
