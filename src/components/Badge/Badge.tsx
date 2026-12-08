import { useId, type ComponentType } from 'react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/en'
import type { BadgeId, BadgeStatus } from '../../lib/badges'
import { formatNumber } from '../../lib/format'
import { useSettings } from '../../settings/context'
import type { ArtProps } from './artKit'
import { AllModesArt, BorderArt, NightTrainArt, StatesArt, SummitArt, UbahnArt } from './artJourneys'
import { FirstTripArt, Km10000Art, Km1000Art, Km3000Art } from './artMilestones'
import { badgeColors, type Face } from './palette'
import { BadgeShape, type BadgeShapeName } from './shapes'
import './Badge.css'

interface BadgeDesign {
  shape: BadgeShapeName
  face: Face
  Art: ComponentType<ArtProps>
  /** Words printed on the pin, if any. */
  pin?: TranslationKey
}

const DESIGNS: Record<BadgeId, BadgeDesign> = {
  'first-trip': { shape: 'circle', face: 'cream', Art: FirstTripArt, pin: 'badge.pin.firstTrip' },
  'km-1000': { shape: 'circle', face: 'cream', Art: Km1000Art, pin: 'badge.pin.km' },
  'km-3000': { shape: 'square', face: 'black', Art: Km3000Art, pin: 'badge.pin.km' },
  'km-10000': { shape: 'octagon', face: 'cream', Art: Km10000Art, pin: 'badge.pin.km' },
  'night-train': { shape: 'square', face: 'black', Art: NightTrainArt },
  summit: { shape: 'hexagon', face: 'cream', Art: SummitArt },
  'border-crosser': { shape: 'shield', face: 'cream', Art: BorderArt, pin: 'badge.pin.countries' },
  'all-modes': { shape: 'octagon', face: 'cream', Art: AllModesArt },
  states: { shape: 'hexagon', face: 'cream', Art: StatesArt },
  'vienna-ubahn': { shape: 'circle', face: 'black', Art: UbahnArt },
}

interface BadgeProps {
  status: BadgeStatus
  /** Rendered width and height in px. */
  size?: number
  className?: string
}

/** One enamel pin. Earned: metal and enamel; locked: grey, in the theme's tone. */
export function Badge({ status, size = 88, className }: BadgeProps) {
  const { t, locale } = useI18n()
  const { theme } = useSettings()
  const uid = useId().replace(/:/g, '')
  const design = DESIGNS[status.id]
  const earned = !!status.earnedAt
  const c = badgeColors(earned, design.face, theme)
  const { Art } = design
  return (
    <svg
      className={`badge${earned ? '' : ' badge--locked'}${className ? ` ${className}` : ''}`}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <BadgeShape shape={design.shape} colors={c} gradientId={`${uid}-rim`} />
      <Art c={c} status={status} uid={uid} pin={design.pin ? t(design.pin) : ''} num={(n) => formatNumber(n, locale)} />
    </svg>
  )
}
