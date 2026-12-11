import type { Network } from './types'

/** S-Bahn Kärnten (ÖBB) in Carinthia. Please check the line list against the current timetable. */
export const sbahnKaernten: Network = {
  id: 'sbahn-kaernten',
  name: { en: 'S-Bahn Carinthia', de: 'S-Bahn Kärnten' },
  modes: ['train'],
  bbox: [12.65, 46.37, 15.07, 47.13],
  lines: ['S1', 'S2', 'S3', 'S4'],
  asOf: '2026-12',
}
