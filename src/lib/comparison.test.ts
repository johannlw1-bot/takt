import { describe, expect, it } from 'vitest'
import { co2CarKg, co2EmittedKg, co2SavedKg } from './co2'
import { compareDistance } from './comparison'
import { nextKmGoal } from './milestones'

describe('compareDistance', () => {
  it('uses laps of the Ringstraße for very short distances', () => {
    expect(compareDistance(17)).toEqual({ kind: 'ring', times: 3 })
    expect(compareDistance(2)).toEqual({ kind: 'ring', times: 1 })
  })

  it('picks the closest reference route', () => {
    const venice = compareDistance(450)
    expect(venice).toMatchObject({ kind: 'route', from: 'place.vienna', to: 'place.venice' })
    expect(compareDistance(911)).toMatchObject({ kind: 'route', to: 'place.paris' })
  })

  it('switches to laps around the Earth for long distances', () => {
    const result = compareDistance(60_112)
    expect(result.kind).toBe('laps')
    expect(result.kind === 'laps' && result.laps).toBeCloseTo(1.5, 1)
  })

  it('says nothing about zero', () => {
    expect(compareDistance(0)).toEqual({ kind: 'none' })
  })
})

describe('nextKmGoal', () => {
  it('walks through the km badges', () => {
    expect(nextKmGoal(0)).toEqual({ goal: 1000, previous: 0, progress: 0 })
    expect(nextKmGoal(911).goal).toBe(1000)
    expect(nextKmGoal(1000)).toEqual({ goal: 3000, previous: 1000, progress: 0 })
    expect(nextKmGoal(6500)).toEqual({ goal: 10_000, previous: 3000, progress: 0.5 })
  })

  it('continues in steps of 10,000 km after the last badge', () => {
    expect(nextKmGoal(12_500)).toEqual({ goal: 20_000, previous: 10_000, progress: 0.25 })
  })
})

describe('co2SavedKg', () => {
  it('compares against an average car and never goes negative', () => {
    // UBA 2024: car 164 g, long-distance train 26 g, regional train 44 g per passenger-km.
    expect(co2SavedKg('train', 100)).toBeCloseTo(13.8)
    expect(co2SavedKg('train', 20)).toBeCloseTo(2.4)
    expect(co2EmittedKg('bus', 10)).toBeCloseTo(0.9)
    expect(co2EmittedKg('bus', 200)).toBeCloseTo(6)
    expect(co2CarKg(100)).toBeCloseTo(16.4)
    expect(co2SavedKg('ferry', -5)).toBe(0)
  })
})
