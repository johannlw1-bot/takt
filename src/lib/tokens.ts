/** Read a design token (CSS custom property) from :root, e.g. readToken('--color-bg'). */
export function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

/** Mix a hex color with white. `amount` 0 = unchanged, 1 = white. */
export function lighten(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const channel = (shift: number) => {
    const c = (n >> shift) & 255
    return Math.round(c + (255 - c) * amount)
  }
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`
}
