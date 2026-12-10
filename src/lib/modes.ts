import type { Leg, TransportMode, Trip } from '../types/transit'

/**
 * The one place that decides which of Transitly's six categories a vehicle belongs to.
 *
 * - train:     long-distance, high-speed, regional, S-Bahn / suburban, night trains
 * - metro:     U-Bahn / subway / metro
 * - tram:      tram / streetcar / light rail
 * - bus:       city bus, coach
 * - ferry:     ferry, boat
 * - cable-car: aerial cable car, gondola, funicular, rack railway
 */

/** MOTIS / Transitous modes → Transitly category. Walking, cars, planes etc. are not transit: null. */
const MOTIS_MODES: Record<string, TransportMode> = {
  HIGHSPEED_RAIL: 'train',
  LONG_DISTANCE: 'train',
  NIGHT_RAIL: 'train',
  REGIONAL_RAIL: 'train',
  REGIONAL_FAST_RAIL: 'train',
  RAIL: 'train',
  SUBURBAN: 'train',
  SUBWAY: 'metro',
  METRO: 'metro',
  TRAM: 'tram',
  BUS: 'bus',
  COACH: 'bus',
  FERRY: 'ferry',
  CABLE_CAR: 'cable-car',
  AERIAL_LIFT: 'cable-car',
  GONDOLA: 'cable-car',
  FUNICULAR: 'cable-car',
  RACK_RAILWAY: 'cable-car',
}

export function fromMotisMode(motisMode: string): TransportMode | null {
  return MOTIS_MODES[motisMode] ?? null
}

/** Modes stored by takt (the app's former name) before the six categories (DB schema v1–v3, export files). */
const LEGACY_MODES: Record<string, TransportMode> = {
  'long-distance': 'train',
  regional: 'train',
}

const CATEGORIES = new Set<string>(['train', 'metro', 'tram', 'bus', 'ferry', 'cable-car'])

/** Any stored mode (current, legacy or a raw MOTIS mode) → category. Unknown values become train. */
export function normalizeMode(mode: string | undefined): TransportMode {
  if (mode && CATEGORIES.has(mode)) return mode as TransportMode
  if (mode && LEGACY_MODES[mode]) return LEGACY_MODES[mode]
  return (mode && fromMotisMode(mode)) || 'train'
}

/** A trip with every mode (trip and legs) mapped to the current categories. Nothing else changes. */
export function migrateTrip<T extends Pick<Trip, 'mode' | 'legs'>>(trip: T): T {
  const legs = (trip.legs ?? []).map((leg: Leg) => ({ ...leg, mode: normalizeMode(leg.mode) }))
  return { ...trip, mode: normalizeMode(trip.mode), legs }
}
