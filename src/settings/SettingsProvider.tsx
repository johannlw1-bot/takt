import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { db } from '../db/db'
import { SettingsContext } from './context'
import { DEFAULT_SETTINGS, type Settings } from './settings'

/** Language choice of earlier versions, kept in localStorage before settings moved to Dexie. */
const LEGACY_LOCALE_KEY = 'takt.locale'

/** Settings live in IndexedDB like all user data; defaults apply until something is changed. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const rows = useLiveQuery(() => db.settings.toArray(), [])

  const settings = useMemo<Settings>(() => {
    const stored = Object.fromEntries((rows ?? []).map((r) => [r.key, r.value]))
    return { ...DEFAULT_SETTINGS, ...stored }
  }, [rows])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    const entries = Object.entries(patch).map(([key, value]) => ({ key, value }) as never)
    void db.settings.bulkPut(entries)
  }, [])

  // One-time migration of the old localStorage language choice.
  useEffect(() => {
    try {
      const legacy = localStorage.getItem(LEGACY_LOCALE_KEY)
      if (legacy === 'en' || legacy === 'de') updateSettings({ language: legacy })
      localStorage.removeItem(LEGACY_LOCALE_KEY)
    } catch {
      // Storage unavailable — nothing to migrate.
    }
  }, [updateSettings])

  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
