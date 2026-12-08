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
    fadeAtHorizon(m)
  })
}

/**
 * Near the globe's rim a route is seen edge-on: its whole length squeezes into a few pixels while
 * the glow keeps its full screen-space width, so it piles up into a bright blob. Fade the glow
 * layers out as the surface turns away from the camera.
 */
function fadeAtHorizon(m: THREE.Material) {
  if (m.userData.horizonFade) return
  m.userData.horizonFade = true
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vFacing;\nvoid main() {')
      .replace(
        'vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );',
        `vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
        // The globe is centered at the origin, so the position is also the surface normal.
        vFacing = dot( normalize( mat3( modelViewMatrix ) * instanceStart ), normalize( -start.xyz ) );`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float vFacing;\nvoid main() {')
      .replace(
        'gl_FragColor = vec4( diffuseColor.rgb, alpha );',
        'gl_FragColor = vec4( diffuseColor.rgb, alpha * smoothstep( 0.08, 0.5, vFacing ) );',
      )
  }
  m.customProgramCacheKey = () => 'takt-horizon-fade'
  m.needsUpdate = true
}
