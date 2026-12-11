/** Root font size the design is drawn for. */
const BASE_PX = 16

/**
 * How much larger the user's text size is than the design's (1 = default, at most 2). Map labels are
 * set in pixels, so they multiply by this to follow the browser/system text size like the rest.
 */
export function textScale(rootPx: number = parseFloat(globalThis.getComputedStyle?.(document.documentElement).fontSize ?? '') || BASE_PX): number {
  return Math.min(Math.max(rootPx / BASE_PX, 1), 2)
}
