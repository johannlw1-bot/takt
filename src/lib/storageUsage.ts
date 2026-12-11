/**
 * How much this app stores on the device (trips, tracks, cached map tiles and app files), or null
 * when the browser doesn't say. Never throws.
 */
export async function storageUsed(storage: Pick<StorageManager, 'estimate'> | undefined = globalThis.navigator?.storage): Promise<number | null> {
  try {
    const { usage } = (await storage?.estimate?.()) ?? {}
    return typeof usage === 'number' ? usage : null
  } catch {
    return null
  }
}

/** "0,4 MB", "12 MB", "1,2 GB" in the UI's number format. */
export function formatBytes(bytes: number, numberLocale: string): string {
  const gb = bytes >= 1e9
  const value = bytes / (gb ? 1e9 : 1e6)
  const digits = value < 10 ? 1 : 0
  const n = new Intl.NumberFormat(numberLocale, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value)
  return `${n} ${gb ? 'GB' : 'MB'}`
}
