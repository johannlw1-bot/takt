import { describe, expect, it } from 'vitest'
import { textScale } from './textScale'

describe('textScale', () => {
  it('follows the root size, never smaller than the design and at most double', () => {
    expect(textScale(16)).toBe(1)
    expect(textScale(24)).toBe(1.5)
    expect(textScale(12)).toBe(1)
    expect(textScale(48)).toBe(2)
  })
})
