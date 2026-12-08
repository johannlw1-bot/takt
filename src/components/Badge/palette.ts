import type { Theme } from '../../settings/useTheme'

/**
 * Badge colors: the only hex values outside tokens.css (see docs/DESIGN.md → Badges).
 * Earned badges are enamel pins and look the same in light and dark; locked ones are grey and
 * follow the theme so they sit quietly on either background.
 */
export interface BadgeColors {
  /** Metal rim gradient: from, middle, to. */
  rim: [string, string, string]
  face: string
  /** Lines and type on the face. */
  ink: string
  /** The one small colored detail. */
  accent: string
  /** Filled shapes that are not ink (collected dots in locked badges). */
  fill: string
}

const METAL: BadgeColors['rim'] = ['#E4DCCD', '#B9AE9B', '#DCD3C3']
const CREAM = '#F7F4EC'
const BLACK = '#1B1B19'
const ACCENT = '#E0663F'

export type Face = 'cream' | 'black'

export function badgeColors(earned: boolean, face: Face, theme: Theme): BadgeColors {
  if (!earned) {
    return theme === 'dark'
      ? { rim: ['#353431', '#353431', '#353431'], face: '#262624', ink: '#5E5C57', accent: '#5E5C57', fill: '#4A4945' }
      : { rim: ['#E4E2DD', '#E4E2DD', '#E4E2DD'], face: '#EFEEEA', ink: '#B4B1AA', accent: '#B4B1AA', fill: '#8E8B84' }
  }
  return face === 'black'
    ? { rim: METAL, face: BLACK, ink: CREAM, accent: ACCENT, fill: CREAM }
    : { rim: METAL, face: CREAM, ink: BLACK, accent: ACCENT, fill: BLACK }
}
