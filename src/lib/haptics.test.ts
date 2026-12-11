import { afterEach, describe, expect, it, vi } from 'vitest'
import { buzz, HAPTICS } from './haptics'

afterEach(() => vi.unstubAllGlobals())

describe('buzz', () => {
  it('vibrates the pattern where the browser can', () => {
    const vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate })
    buzz(HAPTICS.saved)
    expect(vibrate).toHaveBeenCalledWith([20, 60, 20])
  })

  it('stays quiet without vibration, or when it throws', () => {
    vi.stubGlobal('navigator', {})
    expect(() => buzz(HAPTICS.checkIn)).not.toThrow()
    vi.stubGlobal('navigator', { vibrate: () => { throw new Error('no gesture') } })
    expect(() => buzz(HAPTICS.checkIn)).not.toThrow()
  })
})
