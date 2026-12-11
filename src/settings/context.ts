import { createContext, useContext } from 'react'
import type { Settings } from './settings'
import type { Theme } from './useTheme'

export interface SettingsValue {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  /** The resolved light/dark theme (appearance 'system' follows the device). */
  theme: Theme
  /** false until the stored settings are read (defaults stand in until then). */
  loaded: boolean
}

export const SettingsContext = createContext<SettingsValue | null>(null)

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>')
  return ctx
}
