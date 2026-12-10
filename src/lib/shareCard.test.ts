import { describe, expect, it } from 'vitest'
import { fitTrack, fitTracks, shareFileName, thin } from './shareCard'

const box = { x: 100, y: 200, width: 800, height: 400 }

describe('share card', () => {
  it('fits a track into the box, keeping proportions and north up', () => {
    // Wider than tall: fills the width, centered vertically.
    const px = fitTrack([[13.85, 46.62], [16.37, 48.19]], box)
    const xs = px.map((p) => p[0])
    const ys = px.map((p) => p[1])
    expect(Math.min(...xs)).toBeCloseTo(100 + (800 - (Math.max(...xs) - Math.min(...xs))) / 2)
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(400.001)
    for (const [x, y] of px) {
      expect(x).toBeGreaterThanOrEqual(100 - 1e-6)
      expect(x).toBeLessThanOrEqual(900 + 1e-6)
      expect(y).toBeGreaterThanOrEqual(200 - 1e-6)
      expect(y).toBeLessThanOrEqual(600 + 1e-6)
    }
    // Vienna (north-east) is right and higher up (smaller y) than Villach.
    expect(px[1][0]).toBeGreaterThan(px[0][0])
    expect(px[1][1]).toBeLessThan(px[0][1])
  })

  it('fits several tracks with one projection', () => {
    const [a, b] = fitTracks([[[0, 0], [1, 0]], [[1, 0], [2, 0]]], box)
    expect(a).toHaveLength(2)
    expect(b[0]).toEqual(a[1]) // the shared point lands in the same place
    expect(b[1][0]).toBeCloseTo(900)
  })

  it('puts a single point in the middle', () => {
    expect(fitTrack([[16, 48]], box)).toEqual([[500, 400]])
  })

  it('thins long tracks but keeps both ends', () => {
    const pts = Array.from({ length: 10_001 }, (_, i) => i)
    const few = thin(pts, 500)
    expect(few).toHaveLength(500)
    expect(few[0]).toBe(0)
    expect(few.at(-1)).toBe(10_000)
    expect(thin([1, 2, 3], 500)).toEqual([1, 2, 3])
  })

  it('names the file after the trip', () => {
    expect(shareFileName('Villach Hbf', 'Wien Hauptbahnhof', '2026-12-15T07:33:00+01:00')).toBe('transitly-villach-hbf-wien-hauptbahnhof-2026-12-15.png')
    expect(shareFileName('Döbriach', 'Straße', '2026-01-02')).toBe('transitly-dobriach-strasse-2026-01-02.png')
  })
})
