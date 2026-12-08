declare module 'solar-calculator' {
  /** Julian centuries since J2000 for a date. */
  export function century(date: Date | number): number
  /** Equation of time in minutes. */
  export function equationOfTime(century: number): number
  /** Solar declination in degrees. */
  export function declination(century: number): number
}
