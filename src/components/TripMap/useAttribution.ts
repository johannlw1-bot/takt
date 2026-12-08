import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useRef, type RefObject } from 'react'
import { useI18n } from '../../i18n/context'
import { FOSSGIS_ROUTING_URL } from '../../providers/shapes/roadShapes'
import type { Trip } from '../../types/transit'

/**
 * The map's attribution: always one visible line (never collapsed behind an "i"). When a shown
 * route was drawn with FOSSGIS road routing, their usage policy asks for credit and a
 * "fix the map" link: both are added then.
 */
export function useAttribution(mapRef: RefObject<MapLibreMap | null>, ready: boolean, trips: Trip[], focusTripId: number | null) {
  const { t } = useI18n()
  const shown = focusTripId == null ? trips : trips.filter((trip) => trip.id === focusTripId)
  const road = shown.some((trip) => trip.legs.some((leg) => leg.geometrySource === 'road'))
  const custom = road
    ? `${t('map.roadRouting')}: <a href="${FOSSGIS_ROUTING_URL}" target="_blank" rel="noopener">FOSSGIS</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">${t('map.fixTheMap')}</a>`
    : undefined
  const control = useRef<maplibregl.AttributionControl | null>(null)

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    if (control.current && map.hasControl(control.current)) map.removeControl(control.current)
    control.current = new maplibregl.AttributionControl({ compact: false, customAttribution: custom })
    map.addControl(control.current, 'bottom-right')
  }, [mapRef, ready, custom])
}
