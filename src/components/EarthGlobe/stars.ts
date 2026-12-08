import * as THREE from 'three'
import { readToken } from '../../lib/tokens'

/** A subtle, static starfield on a large sphere around the globe (no texture, works offline). */
export function createStarfield(radius: number, count = 1600): THREE.Points {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const tint = new THREE.Color(readToken('--color-star'))
  // Deterministic pseudo-random numbers, so the sky looks the same on every start.
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

  for (let i = 0; i < count; i++) {
    // Uniform direction on the sphere.
    const z = random() * 2 - 1
    const a = random() * Math.PI * 2
    const r = Math.sqrt(1 - z * z)
    positions.set([radius * r * Math.cos(a), radius * z, radius * r * Math.sin(a)], i * 3)
    // Mostly faint stars, a few brighter ones.
    const brightness = 0.15 + 0.85 * random() ** 4
    colors.set([tint.r * brightness, tint.g * brightness, tint.b * brightness], i * 3)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.PointsMaterial({
    size: 1.6,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  })
  return new THREE.Points(geometry, material)
}
