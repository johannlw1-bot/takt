import maplibregl, { type MapGeoJSONFeature, type StyleSpecification } from 'maplibre-gl'
import type { RefObject } from 'react'
import type { StopPick } from './TripMap'
import { LINE_LAYERS, STOP_LAYERS } from './tripLayers'

/** Tap tolerance in px, finger-sized. */
const HIT = 12

interface CreateOptions {
  container: HTMLElement
  style: StyleSpecification
  view: { center: [number, number]; zoom: number }
  cooperative?: boolean
  /** "Use two fingers" and friends, and the canvas's name for screen readers, in the UI language. */
  help: { mobile: string; windows: string; mac: string; title: string }
  onStyleLoad: () => void
  /** Read on every tap, so the map never holds stale callbacks. */
  handlers: RefObject<{ onSelectTrip?: (tripId: number) => void; onSelectStop?: (pick: StopPick) => void }>
}

const first = (features: MapGeoJSONFeature[]) => features[0] as MapGeoJSONFeature | undefined

/** The MapLibre map with Transitly's settings: no rotation or pitch, quiet offline errors, taps on stops and lines. */
export function createTripMap({ container, style, view, cooperative, help, onStyleLoad, handlers }: CreateOptions) {
  const map = new maplibregl.Map({
    container,
    style,
    ...view,
    attributionControl: false,
    cooperativeGestures: cooperative,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    locale: {
      'CooperativeGesturesHandler.MobileHelpText': help.mobile,
      'CooperativeGesturesHandler.WindowsHelpText': help.windows,
      'CooperativeGesturesHandler.MacHelpText': help.mac,
      'Map.Title': help.title,
    },
  })
  map.touchZoomRotate.disableRotation()
  // Tile requests fail while offline — expected, so don't flood the console. Log everything else.
  map.on('error', (e) => {
    if (navigator.onLine) console.warn('Map error', e.error)
  })
  // Offline-first: our layers go in as soon as the style is parsed, not after the tiles ('load').
  map.on('style.load', onStyleLoad)
  map.on('click', (e) => {
    const box: [[number, number], [number, number]] = [
      [e.point.x - HIT, e.point.y - HIT],
      [e.point.x + HIT, e.point.y + HIT],
    ]
    const { onSelectTrip, onSelectStop } = handlers.current
    const stop = onSelectStop && first(map.queryRenderedFeatures(box, { layers: STOP_LAYERS }))
    if (stop && onSelectStop) return onSelectStop(stop.properties as StopPick)
    const line = onSelectTrip && first(map.queryRenderedFeatures(box, { layers: LINE_LAYERS }))
    if (line && onSelectTrip) onSelectTrip(line.properties.tripId as number)
  })
  return map
}
