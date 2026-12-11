import { describe, expect, it } from 'vitest'
import type { LonLat } from '../types/transit'
import { simplifyLine } from './simplify'

describe('simplifyLine', () => {
  it('drops points on a straight stretch and keeps the ends', () => {
    const straight: LonLat[] = Array.from({ length: 100 }, (_, i) => [13 + i * 0.001, 46 + i * 0.0005])
    expect(simplifyLine(straight, 5)).toEqual([straight[0], straight[99]])
  })

  it('keeps a corner bigger than the tolerance, not a wiggle smaller than it', () => {
    const corner: LonLat[] = [[13, 46], [13.005, 46], [13.01, 46], [13.01, 46.005], [13.01, 46.01]]
    expect(simplifyLine(corner, 5)).toEqual([[13, 46], [13.01, 46], [13.01, 46.01]])
    // 2 m off the line (0.000018° of latitude): gone at 5 m.
    const wiggle: LonLat[] = [[13, 46], [13.005, 46.000018], [13.01, 46]]
    expect(simplifyLine(wiggle, 5)).toEqual([[13, 46], [13.01, 46]])
  })

  it('leaves short lines alone', () => {
    expect(simplifyLine([[13, 46], [14, 47]], 5)).toEqual([[13, 46], [14, 47]])
  })
})
