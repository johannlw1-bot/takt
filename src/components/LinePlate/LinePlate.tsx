import { modeColorVar, type TransportMode } from '../../types/transit'
import './LinePlate.css'

/** A line number on a small plate in its mode color. */
export function LinePlate({ mode, line }: { mode: TransportMode; line: string }) {
  return (
    <span className="line-plate" style={{ '--plate-mode': modeColorVar(mode) } as React.CSSProperties}>
      {line}
    </span>
  )
}
