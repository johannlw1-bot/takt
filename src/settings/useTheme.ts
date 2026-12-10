import { useEffect, useSyncExternalStore } from 'react'
import type { Appearance } from './settings'

export type Theme = 'light' | 'dark'

/**
 * Mirror of the appearance setting, read by the inline script in index.html before first paint.
 * Keeps the former app name "takt" on purpose: renaming the key would lose the stored choice.
 */
export const APPEARANCE_STORAGE_KEY = 'takt.appearance'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function subscribeSystem(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const systemTheme = (): Theme => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light')

export function resolveTheme(appearance: Appearance, system: Theme): Theme {
  return appearance === 'system' ? system : appearance
}

/**
 * Apply the appearance: sets <html data-theme>, which switches every token in tokens.css, and keeps
 * a copy in localStorage so the next start paints in the right theme at once. Returns the theme.
 */
export function useTheme(appearance: Appearance): Theme {
  const system = useSyncExternalStore(subscribeSystem, systemTheme, () => 'light' as Theme)
  const theme = resolveTheme(appearance, system)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    // The browser UI (status bar) follows the app background.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--color-bg').trim())
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, appearance)
    } catch {
      // Storage unavailable: the theme still applies, only the first paint may differ.
    }
  }, [theme, appearance])

  return theme
}
