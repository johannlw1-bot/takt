import type { Network } from './types'

/** Vienna's U-Bahn. U5 opens later: add it here then (the badge follows this list). */
export const wienUbahn: Network = {
  id: 'wien-ubahn',
  name: { en: 'Vienna U-Bahn', de: 'Wiener U-Bahn' },
  modes: ['metro'],
  bbox: [16.18, 48.11, 16.58, 48.33],
  lines: ['U1', 'U2', 'U3', 'U4', 'U6'],
  asOf: '2026-12',
}
