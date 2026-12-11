import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(__dirname, '..')
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) && !name.includes('.test.') ? [path] : []
  })

/** Modules that load MapLibre at runtime: only lazily imported code may use them. */
const MAPLIBRE_RUNTIME = /from '(maplibre-gl|.*TripMap\/(camera|useAttribution))'/

describe('bundle', () => {
  it('MapLibre (1 MB) stays out of the app shell: only the lazy map folder imports it at runtime', () => {
    const offenders = files(SRC)
      .filter((f) => !relative(SRC, f).startsWith('components/TripMap/'))
      .filter((f) => readFileSync(f, 'utf8').split('\n').some((line) => /^import (?!type )/.test(line) && MAPLIBRE_RUNTIME.test(line)))
      .map((f) => relative(SRC, f))
    expect(offenders).toEqual([])
  })
})
