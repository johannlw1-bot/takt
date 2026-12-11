/** A short tap for getting on, a double tap for a saved trip. */
export const HAPTICS = { checkIn: [30], saved: [20, 60, 20] } as const

/** Vibrate where the browser can (Android; iOS Safari can't) — never an error. */
export function buzz(pattern: readonly number[]): void {
  try {
    navigator.vibrate?.([...pattern])
  } catch {
    // Some browsers throw without a user gesture; a missed buzz is fine.
  }
}
