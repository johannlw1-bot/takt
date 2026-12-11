/**
 * Ask the browser to keep our data even when space runs low (otherwise Safari and Chrome may
 * clear IndexedDB of sites not used for a while). Asked after the user saves or imports trips –
 * then there's something worth keeping, and Firefox's prompt comes at a moment that explains itself.
 * Never throws: without the API (or if denied) the app works exactly as before.
 */
export async function keepData(storage: Pick<StorageManager, 'persist' | 'persisted'> | undefined = globalThis.navigator?.storage): Promise<boolean> {
  try {
    if (!storage?.persist || !storage.persisted) return false
    if (await storage.persisted()) return true
    return await storage.persist()
  } catch {
    return false
  }
}

/** Whether the data is already kept for good (false if unknown). */
export async function isDataKept(storage: Pick<StorageManager, 'persisted'> | undefined = globalThis.navigator?.storage): Promise<boolean> {
  try {
    return (await storage?.persisted?.()) ?? false
  } catch {
    return false
  }
}
