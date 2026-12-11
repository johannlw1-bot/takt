import { describe, expect, it } from 'vitest'

// Every source module as text (Vite reads them; no Node APIs needed).
const sources = import.meta.glob<string>(['../**/*.ts', '../**/*.tsx', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true })

/** Modules that load MapLibre at runtime: only lazily imported code may use them. */
const MAPLIBRE_RUNTIME = /from '(maplibre-gl|.*TripMap\/(camera|useAttribution))'/

describe('bundle', () => {
  it('MapLibre (1 MB) stays out of the app shell: only the lazy map folder imports it at runtime', () => {
    const offenders = Object.entries(sources)
      .filter(([path]) => !path.startsWith('../components/TripMap/'))
      .filter(([, text]) => text.split('\n').some((line) => /^import (?!type )/.test(line) && MAPLIBRE_RUNTIME.test(line)))
      .map(([path]) => path)
    expect(Object.keys(sources).length).toBeGreaterThan(100)
    expect(offenders).toEqual([])
  })
})
