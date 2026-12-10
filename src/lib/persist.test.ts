import { describe, expect, it, vi } from 'vitest'
import { isDataKept, keepData } from './persist'

describe('keeping data', () => {
  it('asks only when not yet persisted', async () => {
    const persist = vi.fn(async () => true)
    expect(await keepData({ persisted: async () => true, persist })).toBe(true)
    expect(persist).not.toHaveBeenCalled()
    expect(await keepData({ persisted: async () => false, persist })).toBe(true)
    expect(persist).toHaveBeenCalledOnce()
  })

  it('never throws, whatever the browser does', async () => {
    expect(await keepData(undefined)).toBe(false)
    expect(await keepData({ persisted: async () => false, persist: async () => Promise.reject(new Error('no')) })).toBe(false)
    expect(await isDataKept(undefined)).toBe(false)
    expect(await isDataKept({ persisted: async () => true })).toBe(true)
  })
})
