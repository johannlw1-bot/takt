import { AUSTRIAN_STATES } from '../../lib/austria'

/**
 * Austria's states as SVG paths for the "Bundesländer" badge: an equirectangular projection
 * (longitude scaled by cos of the mid latitude), fitted into the face, points thinned to 0.6 px.
 */
const BOX = { x: 22, y: 38, width: 76, height: 44 }

const all = AUSTRIAN_STATES.flatMap((s) => s.polygons.flatMap((p) => p[0]))
const minLon = Math.min(...all.map((p) => p[0]))
const maxLon = Math.max(...all.map((p) => p[0]))
const minLat = Math.min(...all.map((p) => p[1]))
const maxLat = Math.max(...all.map((p) => p[1]))
const kx = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180)
const scale = Math.min(BOX.width / ((maxLon - minLon) * kx), BOX.height / (maxLat - minLat))
const offsetX = BOX.x + (BOX.width - (maxLon - minLon) * kx * scale) / 2
const offsetY = BOX.y + (BOX.height - (maxLat - minLat) * scale) / 2

function ringPath(ring: number[][]): string {
  const out: string[] = []
  let last: [number, number] | null = null
  for (const [lon, lat] of ring) {
    const x = offsetX + (lon - minLon) * kx * scale
    const y = offsetY + (maxLat - lat) * scale
    if (last && Math.hypot(x - last[0], y - last[1]) < 0.6) continue
    out.push(`${x.toFixed(1)} ${y.toFixed(1)}`)
    last = [x, y]
  }
  return `M${out.join('L')}Z`
}

export const AUSTRIA_PATHS: { name: string; d: string }[] = AUSTRIAN_STATES.map((s) => ({
  name: s.name,
  d: s.polygons.map((p) => p.map(ringPath).join('')).join(''),
}))
