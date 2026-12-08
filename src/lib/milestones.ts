/** Kilometer badges (lib/badges.ts) — also the steps of the passport's progress ring. */
export const KM_MILESTONES = [1_000, 3_000, 10_000] as const

/** Beyond the last badge the ring keeps going in steps of this size. */
const STEP_AFTER_LAST = 10_000

/** The next kilometer goal above `km` and the progress (0–1) from the previous goal towards it. */
export function nextKmGoal(km: number): { goal: number; previous: number; progress: number } {
  let previous = 0
  for (const goal of KM_MILESTONES) {
    if (km < goal) return { goal, previous, progress: (km - previous) / (goal - previous) }
    previous = goal
  }
  const goal = (Math.floor(km / STEP_AFTER_LAST) + 1) * STEP_AFTER_LAST
  previous = goal - STEP_AFTER_LAST
  return { goal, previous, progress: (km - previous) / STEP_AFTER_LAST }
}
