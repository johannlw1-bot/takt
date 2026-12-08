import type { SVGProps } from 'react'
import type { BadgeStatus } from '../../lib/badges'
import type { BadgeColors } from './palette'

export interface ArtProps {
  c: BadgeColors
  status: BadgeStatus
  /** Text printed on the pin (already translated). */
  pin: string
  /** Formatted numbers ("1.000" / "1,000"). */
  num: (n: number) => string
  /** Unique prefix for ids inside the SVG. */
  uid: string
}

/** Type on a pin: bold Geist, centered. */
export function PinText({ size, spacing = 0, ...rest }: SVGProps<SVGTextElement> & { size: number; spacing?: number }) {
  return <text textAnchor="middle" fontSize={size} fontWeight={800} letterSpacing={spacing} style={{ fontFamily: 'var(--font-ui)' }} {...rest} />
}
