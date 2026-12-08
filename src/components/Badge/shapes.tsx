import type { BadgeColors } from './palette'

export type BadgeShapeName = 'circle' | 'hexagon' | 'octagon' | 'shield' | 'square'

/** Outer (rim) and inner (face) outline of each pin shape, in a 120 × 120 box. */
const OUTLINES: Record<BadgeShapeName, [string, string]> = {
  circle: ['M60 4a56 56 0 1 1 0 112a56 56 0 1 1 0-112z', 'M60 11a49 49 0 1 1 0 98a49 49 0 1 1 0-98z'],
  hexagon: ['M60 2L110.2 31V89L60 118L9.8 89V31Z', 'M60 9L104.2 34.5V85.5L60 111L15.8 85.5V34.5Z'],
  octagon: [
    'M38.2 7.3H81.8L112.7 38.2V81.8L81.8 112.7H38.2L7.3 81.8V38.2Z',
    'M40.9 13.8H79.1L106.2 40.9V79.1L79.1 106.2H40.9L13.8 79.1V40.9Z',
  ],
  shield: ['M60 8L104 22V58C104 86 84 104 60 114C36 104 16 86 16 58V22Z', 'M60 15L97 27V58C97 82 80 98 60 107C40 98 23 82 23 58V27Z'],
  square: [
    'M26 6H94A20 20 0 0 1 114 26V94A20 20 0 0 1 94 114H26A20 20 0 0 1 6 94V26A20 20 0 0 1 26 6Z',
    'M28 13H92A15 15 0 0 1 107 28V92A15 15 0 0 1 92 107H28A15 15 0 0 1 13 92V28A15 15 0 0 1 28 13Z',
  ],
}

/** The pin: metal rim with a light sheen, then the enamel face. */
export function BadgeShape({ shape, colors, gradientId }: { shape: BadgeShapeName; colors: BadgeColors; gradientId: string }) {
  const [outer, inner] = OUTLINES[shape]
  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colors.rim[0]} />
          <stop offset=".5" stopColor={colors.rim[1]} />
          <stop offset="1" stopColor={colors.rim[2]} />
        </linearGradient>
      </defs>
      <path d={outer} fill={`url(#${gradientId})`} />
      <path d={inner} fill={colors.face} />
    </>
  )
}
