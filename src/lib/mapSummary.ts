import type { TranslationKey } from '../i18n/en'
import type { Station, Trip } from '../types/transit'

export type MapSummary =
  | { kind: 'empty' }
  | { kind: 'all'; trips: number; places: number }
  | { kind: 'trip'; from: string; to: string }

/** What the map shows, in words, for screen readers (the canvas itself says nothing). */
export function mapSummary(trips: Trip[], stations: Map<string, Station>, focusTripId: number | null): MapSummary {
  const focus = focusTripId == null ? undefined : trips.find((t) => t.id === focusTripId)
  if (focus) return { kind: 'trip', from: stations.get(focus.originId)?.name ?? '', to: stations.get(focus.destinationId)?.name ?? '' }
  if (trips.length === 0) return { kind: 'empty' }
  const places = new Set(trips.flatMap((t) => [t.originId, t.destinationId]))
  return { kind: 'all', trips: trips.length, places: places.size }
}

/** The summary as one sentence. */
export function summaryText(t: (key: TranslationKey) => string, s: MapSummary): string {
  if (s.kind === 'empty') return t('map.summaryEmpty')
  if (s.kind === 'trip') return t('map.summaryTrip').replace('{from}', s.from).replace('{to}', s.to)
  return t('map.summaryAll').replace('{trips}', String(s.trips)).replace('{places}', String(s.places))
}
