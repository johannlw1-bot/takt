import type { TransportMode } from '../types/transit'

/**
 * Rough CO₂ estimate: kilograms of CO₂e per passenger-kilometer, averaged over typical occupancy
 * (in the range of the figures published by Umweltbundesamt Austria / Germany). Good enough to say
 * "about 40 kg saved", not a carbon audit.
 */
export const CAR_KG_PER_KM = 0.17

const MODE_KG_PER_KM: Record<TransportMode, number> = {
  train: 0.03,
  metro: 0.04,
  tram: 0.04,
  bus: 0.07,
  ferry: 0.12,
  'cable-car': 0.02,
}

/** CO₂ (kg) saved by taking `mode` for `km` instead of driving alone-ish in an average car. */
export function co2SavedKg(mode: TransportMode, km: number): number {
  return Math.max(0, CAR_KG_PER_KM - MODE_KG_PER_KM[mode]) * Math.max(0, km)
}
