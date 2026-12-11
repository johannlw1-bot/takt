import type { TransportMode } from '../types/transit'

/**
 * CO₂ estimate per passenger-kilometer (kg CO₂e incl. fuel/electricity supply), after the German
 * Umweltbundesamt (UBA), reference year 2024, TREMOD 6.71B. Sources and assumptions: docs/co2.md.
 * An estimate to say "about 40 kg saved", not a carbon audit.
 */

/** Car, average occupancy 1.4 people (UBA). */
export const CAR_KG_PER_KM = 0.164

/** Legs longer than this count as long-distance (Fernverkehr) for trains and buses. */
export const LONG_DISTANCE_KM = 50

/** [local, long-distance] factors. Ferry and cable car are own assumptions (UBA has none). */
const MODE_KG_PER_KM: Record<TransportMode, [number, number]> = {
  train: [0.044, 0.026],
  bus: [0.09, 0.03],
  metro: [0.042, 0.042],
  tram: [0.042, 0.042],
  ferry: [0.12, 0.12],
  'cable-car': [0.042, 0.042],
}

/** CO₂ (kg) of riding `km` by `mode`. */
export function co2EmittedKg(mode: TransportMode, km: number): number {
  const [local, long] = MODE_KG_PER_KM[mode]
  return (km > LONG_DISTANCE_KM ? long : local) * Math.max(0, km)
}

/** CO₂ (kg) the same distance would have cost by car. */
export const co2CarKg = (km: number) => CAR_KG_PER_KM * Math.max(0, km)

/** CO₂ (kg) saved by taking `mode` for `km` instead of the car (never negative). */
export function co2SavedKg(mode: TransportMode, km: number): number {
  return Math.max(0, co2CarKg(km) - co2EmittedKg(mode, km))
}
