import { visitedStations } from '../../lib/tripGeometry'
import type { Station, Trip } from '../../types/transit'

/** A station dot (with the city label, when it has one) as an HTML element on the globe. */
export interface Marker {
  id: string
  lat: number
  lng: number
  visits: number
  label: string
  el: HTMLElement
}

function createElement(): HTMLElement {
  const el = document.createElement('div')
  el.className = 'earth-marker'
  el.innerHTML = '<span class="earth-marker__dot"></span><span class="earth-marker__label"></span>'
  return el
}

/** Markers for every visited station, reusing elements from `cache` (keyed by station id). */
export function stationMarkers(trips: Trip[], stations: Map<string, Station>, cache: Map<string, Marker>): Marker[] {
  const out = visitedStations(trips, stations).map(({ station, visits, label }) => {
    const marker = cache.get(station.id) ?? { id: station.id, el: createElement() } as Marker
    Object.assign(marker, { lat: station.lat, lng: station.lon, visits, label })
    marker.el.style.setProperty('--dot-size', `${Math.min(4 + (visits - 1) * 1.5, 10)}px`)
    marker.el.querySelector('.earth-marker__label')!.textContent = label
    cache.set(station.id, marker)
    return marker
  })
  const ids = new Set(out.map((m) => m.id))
  for (const id of cache.keys()) if (!ids.has(id)) cache.delete(id)
  return out
}

/** Approximate label box in px (Inter 12 px). */
const LABEL_HEIGHT = 16
const charWidth = 6.6

/**
 * Hide labels that would overlap a label already placed. Most visited stations come first, so
 * they win. `project` returns screen coordinates for a marker.
 */
export function layoutLabels(markers: Marker[], project: (m: Marker) => { x: number; y: number }) {
  const placed: { x1: number; y1: number; x2: number; y2: number }[] = []
  for (const m of markers) {
    if (!m.label) continue
    const { x, y } = project(m)
    const box = { x1: x, y1: y - LABEL_HEIGHT / 2, x2: x + 12 + m.label.length * charWidth, y2: y + LABEL_HEIGHT / 2 }
    const hit = placed.some((p) => box.x1 < p.x2 && box.x2 > p.x1 && box.y1 < p.y2 && box.y2 > p.y1)
    m.el.classList.toggle('earth-marker--collided', hit)
    if (!hit) placed.push(box)
  }
}
