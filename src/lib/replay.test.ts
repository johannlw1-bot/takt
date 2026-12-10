import { describe, expect, it } from 'vitest'
import { easeInOut, prepareTrack, replayAt } from './replay'

// Three points on the equator, 0.1° apart (about 11.1 km each).
const track = prepareTrack([[0, 0], [0.1, 0], [0.2, 0]])

describe('replay', () => {
  it('measures the track', () => {
    expect(track.totalKm).toBeCloseTo(22.24, 1)
  })

  it('puts the dot along the distance and draws what it passed', () => {
    expect(replayAt(track, 0).dot).toEqual([0, 0])
    expect(replayAt(track, 0.25).dot[0]).toBeCloseTo(0.05)
    const half = replayAt(track, 0.75)
    expect(half.dot[0]).toBeCloseTo(0.15)
    expect(half.drawn).toHaveLength(3)
    expect(replayAt(track, 1).dot).toEqual([0.2, 0])
    expect(replayAt(track, 2).km).toBeCloseTo(track.totalKm)
  })

  it('eases in and out', () => {
    expect(easeInOut(0)).toBe(0)
    expect(easeInOut(0.5)).toBe(0.5)
    expect(easeInOut(1)).toBe(1)
    expect(easeInOut(0.1)).toBeLessThan(0.1)
  })
})
