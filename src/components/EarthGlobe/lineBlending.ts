import * as THREE from 'three'
import type { RoutePath } from './routeData'

/** Draw order and stencil reference per layer: faint and wide first, the sharp core last. */
const LAYER_ORDER: Record<RoutePath['layer'], number> = { halo: 1, 'glow-wide': 2, glow: 3, core: 4 }

/**
 * Translucent fat lines overlap themselves at every vertex, so their alpha adds up into visible
 * "beads". The stencil buffer lets each glow layer blend into a pixel only once per frame.
 * The core is opaque and needs nothing.
 */
export function applyLineBlending(scene: THREE.Scene) {
  scene.traverse((obj) => {
    const data = (obj.parent as { __data?: RoutePath } | null)?.__data
    if (!data?.layer || !(obj as THREE.Mesh).material) return
    const order = LAYER_ORDER[data.layer]
    obj.renderOrder = order
    if (data.layer === 'core') return
    const m = (obj as THREE.Mesh).material as THREE.Material
    m.stencilWrite = true
    m.stencilRef = order
    m.stencilFunc = THREE.NotEqualStencilFunc
    m.stencilZPass = THREE.ReplaceStencilOp
    m.depthWrite = false
  })
}
