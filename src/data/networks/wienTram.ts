import type { Network } from './types'

/** Vienna's trams (Wiener Linien; the Badner Bahn is a railway of its own). Please check new lines. */
export const wienTram: Network = {
  id: 'wien-tram',
  name: { en: 'Vienna trams', de: 'Wiener Straßenbahn' },
  modes: ['tram'],
  bbox: [16.18, 48.11, 16.58, 48.33],
  lines: ['1', '2', '5', '6', '9', '10', '11', '18', '25', '26', '30', '31', '33', '37', '38', '40', '41', '42', '43', '44', '46', '49', '52', '60', '62', '71', 'D', 'O'],
  asOf: '2026-12',
}
