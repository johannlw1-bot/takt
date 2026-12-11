import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { db } from '../db/db'
import { ensureMemberSince } from '../db/memberSince'
import { SettingsContext } from './context'
import { DEFAULT_SETTINGS, type Appearance, type Settings } from './settings'
import { APPEARANCE_STORAGE_KEY, useTheme } from './useTheme'

/** Language choice of earlier versions, kept in localStorage before settings moved to Dexie. */
const LEGACY_LOCALE_KEY = 'takt.locale'

function storedAppearance(): Appearance {
  try {
    const value = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

/** Settings live in IndexedDB like all user data; defaults apply until something is changed. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const rows = useLiveQuery(() => db.settings.toArray(), [])

  const settings = useMemo<Settings>(() => {
    // Until IndexedDB answers, keep the theme the inline script in index.html already painted.
    if (rows === undefined) return { ...DEFAULT_SETTINGS, appearance: storedAppearance() }
    const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]))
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

  // First start (or after deleting all data): remember since when this person uses Transitly.
  const needsMemberSince = rows !== undefined && !settings.memberSince
  useEffect(() => {
    if (needsMemberSince) void ensureMemberSince()
  }, [needsMemberSince])

  const theme = useTheme(settings.appearance)
  const loaded = rows !== undefined
  const value = useMemo(() => ({ settings, updateSettings, theme, loaded }), [settings, updateSettings, theme, loaded])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
