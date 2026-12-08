import { modeColorVar, type TransportMode } from '../../types/transit'
import './LinePlate.css'

/** A line name as a neutral pill with a dot in its mode color. Long names end in …, never break. */
export function LinePlate({ mode, line }: { mode: TransportMode; line: string }) {
  return (
    <span className="line-plate" style={{ '--plate-mode': modeColorVar(mode) } as React.CSSProperties}>
      <span className="line-plate__text">{line}</span>
    </span>
  )
}
