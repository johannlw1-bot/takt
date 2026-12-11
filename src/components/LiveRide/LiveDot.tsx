import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import { useEffect } from 'react'
import { isActiveRide } from '../../lib/liveRide'
import { livePosition } from '../../lib/livePosition'
import { readTokens } from '../../lib/tokens'
import { useSettings } from '../../settings/context'
import type { LonLat } from '../../types/transit'

const ID = 'live-dot'
/** The timetable moves in minutes; a step every 10 s is smooth enough on a map. */
const TICK_MS = 10_000

function draw(map: MapLibreMap, at: LonLat | null, theme: 'light' | 'dark') {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: at ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: at } }] : [],
  }
  const source = map.getSource<GeoJSONSource>(ID)
  if (source) source.setData(data)
  else {
    const c = readTokens(['--color-live', '--color-surface'], theme)
    map.addSource(ID, { type: 'geojson', data })
    map.addLayer({
      id: ID,
      type: 'circle',
      source: ID,
      paint: { 'circle-radius': 6, 'circle-color': c['--color-live'], 'circle-stroke-width': 2.5, 'circle-stroke-color': c['--color-surface'] },
    })
  }
  // Above the trip lines, which are (re)added after a style load.
  const layers = map.getStyle().layers
  if (layers[layers.length - 1]?.id !== ID) map.moveLayer(ID)
}

/** While you're checked in: where the vehicle is about now, as a dot in the live color. */
export function LiveDot({ map }: { map: MapLibreMap | null }) {
  const { settings, theme } = useSettings()
  const ride = isActiveRide(settings.activeRide) ? settings.activeRide : null

  useEffect(() => {
    if (!map) return
    const update = () => {
      try {
        draw(map, ride ? livePosition(ride, new Date()) : null, theme)
      } catch {
        // The style is (re)loading: the next 'styledata' or tick draws it.
      }
    }
    update()
    const timer = setInterval(update, TICK_MS)
    map.on('styledata', update)
    return () => {
      clearInterval(timer)
      map.off('styledata', update)
    }
  }, [map, ride, theme])

  return null
}
