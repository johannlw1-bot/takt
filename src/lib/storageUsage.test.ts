import { describe, expect, it } from 'vitest'
import { formatBytes, storageUsed } from './storageUsage'

describe('storage usage', () => {
  it('formats megabytes and gigabytes', () => {
    expect(formatBytes(420_000, 'de-DE')).toBe('0,4 MB')
    expect(formatBytes(12_345_678, 'de-DE')).toBe('12 MB')
    expect(formatBytes(1_234_000_000, 'en-US')).toBe('1.2 GB')
  })

  it('is null without the API or when it fails', async () => {
    expect(await storageUsed(undefined)).toBeNull()
    expect(await storageUsed({ estimate: () => Promise.reject(new Error('no')) })).toBeNull()
    expect(await storageUsed({ estimate: () => Promise.resolve({ usage: 5 }) })).toBe(5)
  })
})
