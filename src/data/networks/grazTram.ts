import type { Network } from './types'

/** Graz trams (Holding Graz Linien), day lines. Please check new lines. */
export const grazTram: Network = {
  id: 'graz-tram',
  name: { en: 'Graz trams', de: 'Grazer Straßenbahn' },
  modes: ['tram'],
  bbox: [15.33, 46.99, 15.54, 47.13],
  lines: ['1', '3', '4', '5', '6', '7'],
  asOf: '2026-12',
}
