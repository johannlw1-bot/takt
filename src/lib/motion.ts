/** The user asked the system to reduce motion (animations become instant). */
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
