import type { Theme } from '../settings/useTheme'

/**
 * Read design tokens (CSS custom properties). With a theme, the values come from a hidden probe
 * element carrying that theme, so they are right even before <html data-theme> has switched.
 */
export function readTokens<K extends string>(names: readonly K[], theme?: Theme): Record<K, string> {
  let el: HTMLElement = document.documentElement
  let probe: HTMLElement | null = null
  if (theme) {
    probe = document.createElement('div')
    probe.dataset.theme = theme
    probe.hidden = true
    document.body.append(probe)
    el = probe
  }
  const style = getComputedStyle(el)
  const out = Object.fromEntries(names.map((n) => [n, style.getPropertyValue(n).trim()])) as Record<K, string>
  probe?.remove()
  return out
}

/** One token from :root, e.g. readToken('--color-bg'). */
export function readToken(name: string): string {
  return readTokens([name])[name]
}
