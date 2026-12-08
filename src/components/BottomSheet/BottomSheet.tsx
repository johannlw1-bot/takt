import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import './BottomSheet.css'

interface BottomSheetProps {
  /** Visible height in px when collapsed (handle + header + a peek of content). */
  peekHeight: number
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  header: ReactNode
  toggleLabel: string
  children: ReactNode
}

/** Distance (px) or velocity (px/ms) after which a drag switches state. */
const DRAG_THRESHOLD = 60
const FLICK_VELOCITY = 0.5

/**
 * Draggable bottom sheet with two snap points (collapsed / expanded).
 * Drag the header area, or tap the handle to toggle.
 */
export function BottomSheet({
  peekHeight,
  expanded,
  onExpandedChange,
  header,
  toggleLabel,
  children,
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLElement>(null)
  const drag = useRef<{ startY: number; startT: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const [dragOffset, setDragOffset] = useState<number | null>(null)

  const collapsedOffset = () => (sheetRef.current?.offsetHeight ?? 0) - peekHeight
  const restOffset = () => (expanded ? 0 : collapsedOffset())

  const onPointerDown = (e: PointerEvent) => {
    suppressClick.current = false
    drag.current = { startY: e.clientY, startT: e.timeStamp, moved: false }
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return
    const dy = e.clientY - drag.current.startY
    if (!drag.current.moved && Math.abs(dy) > 4) {
      // Capture only once a real drag starts, so plain taps still produce clicks.
      drag.current.moved = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (drag.current.moved) {
      setDragOffset(Math.min(Math.max(restOffset() + dy, 0), collapsedOffset()))
    }
  }

  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current
    drag.current = null
    setDragOffset(null)
    if (!d?.moved) return
    suppressClick.current = true
    const dy = e.clientY - d.startY
    const velocity = dy / Math.max(e.timeStamp - d.startT, 1)
    if (dy < -DRAG_THRESHOLD || velocity < -FLICK_VELOCITY) onExpandedChange(true)
    else if (dy > DRAG_THRESHOLD || velocity > FLICK_VELOCITY) onExpandedChange(false)
  }

  const offset = dragOffset ?? (expanded ? 0 : `calc(100% - ${peekHeight}px)`)

  return (
    <section
      ref={sheetRef}
      className={`bottom-sheet${dragOffset != null ? ' bottom-sheet--dragging' : ''}`}
      style={{ transform: `translateY(${typeof offset === 'number' ? `${offset}px` : offset})` }}
    >
      <div
        className="bottom-sheet__grab"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={() => {
          // Tapping the header (or the handle, also via keyboard) toggles; a drag does not.
          if (suppressClick.current) suppressClick.current = false
          else onExpandedChange(!expanded)
        }}
      >
        <button
          type="button"
          className="bottom-sheet__handle"
          aria-expanded={expanded}
          aria-label={toggleLabel}
        />
        {header}
      </div>
      <div className={`bottom-sheet__content${expanded ? '' : ' bottom-sheet__content--locked'}`}>
        {children}
      </div>
    </section>
  )
}
