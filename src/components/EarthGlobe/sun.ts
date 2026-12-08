import * as solar from 'solar-calculator'

/**
 * Sub-solar point [lng, lat] at a moment: where the sun is straight overhead.
 * Same approach as the globe.gl "day-night-cycle" example.
 */
export function sunPosition(date: Date): [number, number] {
  const dayStart = new Date(date).setUTCHours(0, 0, 0, 0)
  const t = solar.century(date)
  const lng = ((dayStart - date.getTime()) / 864e5) * 360 - 180
  return [lng - solar.equationOfTime(t) / 4, solar.declination(t)]
}

/** Unit vector towards [lng, lat] in three-globe's world coordinates. */
export function directionTo([lng, lat]: [number, number]): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((90 - lng) * Math.PI) / 180
  return [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)]
}
