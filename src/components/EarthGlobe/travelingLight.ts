import * as THREE from 'three'
import { haversineKm } from '../../lib/geo'
import type { LonLat } from '../../types/transit'

type GetCoords = (lat: number, lng: number, alt: number) => { x: number; y: number; z: number }

const TRAVEL_MS = 4200
const PAUSE_MS = 1400
const ALTITUDE = 0.004

/** Soft round light: white core, mode-colored halo. */
function glowTexture(): THREE.Texture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.18, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.25)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(canvas)
}

/**
 * A point of light that travels along the newest trip, again and again.
 * It moves in onBeforeRender, so it only costs anything while the globe is rendering.
 */
export function createTravelingLight(getCoords: GetCoords) {
  const material = new THREE.SpriteMaterial({
    map: glowTexture(),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(0.07, 0.07, 1)
  material.sizeAttenuation = false
  sprite.frustumCulled = false
  sprite.visible = false

  let path: LonLat[] = []
  let cumulative: number[] = []
  let start = performance.now()

  const toCamera = new THREE.Vector3()
  sprite.onBeforeRender = (_renderer, _scene, camera) => {
    if (path.length < 2) return
    const t = (performance.now() - start) % (TRAVEL_MS + PAUSE_MS)
    const f = Math.min(t / TRAVEL_MS, 1)
    const eased = f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2
    const [lng, lat] = pointAt(path, cumulative, eased)
    const p = getCoords(lat, lng, ALTITUDE)
    sprite.position.set(p.x, p.y, p.z)
    sprite.updateMatrixWorld()
    // Fade in at the start, out at the end of each run, and out towards the globe's rim.
    toCamera.copy(camera.position).sub(sprite.position).normalize()
    const facing = toCamera.dot(sprite.position.clone().normalize())
    const horizon = Math.min(Math.max((facing - 0.1) / 0.4, 0), 1)
    material.opacity = t > TRAVEL_MS ? 0 : Math.min(1, f * 8, (1 - f) * 8) * horizon
  }

  return {
    object: sprite,
    /** Follow a route (null hides the light). */
    setPath(points: LonLat[] | null, color: string) {
      path = points ?? []
      cumulative = [0]
      for (let i = 1; i < path.length; i++) cumulative.push(cumulative[i - 1] + haversineKm(path[i - 1], path[i]))
      material.color.set(color)
      sprite.visible = path.length > 1
      start = performance.now()
    },
    dispose() {
      material.map?.dispose()
      material.dispose()
    },
  }
}

function pointAt(path: LonLat[], cumulative: number[], f: number): LonLat {
  const target = cumulative[cumulative.length - 1] * f
  let i = 1
  while (i < path.length - 1 && cumulative[i] < target) i++
  const seg = cumulative[i] - cumulative[i - 1] || 1
  const k = Math.min(Math.max((target - cumulative[i - 1]) / seg, 0), 1)
  return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k]
}
