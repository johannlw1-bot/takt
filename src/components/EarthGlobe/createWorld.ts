import Globe, { type GlobeInstance } from 'globe.gl'
import { readToken } from '../../lib/tokens'
import type { LonLat } from '../../types/transit'
import { createEarthMaterial } from './earthMaterial'
import { applyLineBlending } from './lineBlending'
import type { Marker } from './markers'
import type { RoutePath } from './routeData'
import { createStarfield } from './stars'
import { createTravelingLight } from './travelingLight'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Build the globe.gl scene: realistic Earth, atmosphere, stars, route and station layers. */
export function createWorld(el: HTMLElement) {
  const world = new Globe(el, {
    animateIn: false,
    rendererConfig: { antialias: true, stencil: true, powerPreference: 'high-performance' },
  })
    // Taps are hit-tested by pickRoute (finger-sized); globe.gl's hover raycasting isn't needed.
    .enablePointerInteraction(false)
  const renderer = world.renderer()
  // globe.gl already clamps to 2; keep it explicit (performance on high-density phones).
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  const earth = createEarthMaterial(renderer.capabilities.getMaxAnisotropy())

  world
    .backgroundColor(readToken('--color-space'))
    .globeMaterial(earth.material)
    .showAtmosphere(true)
    .atmosphereColor(readToken('--color-atmosphere'))
    .atmosphereAltitude(0.17)
    // Routes
    .pathPoints('points')
    .pathPointLat((p: object) => (p as LonLat)[1])
    .pathPointLng((p: object) => (p as LonLat)[0])
    .pathPointAlt('alt')
    .pathColor('color')
    .pathStroke('stroke')
    .pathDashLength('dash')
    .pathDashGap('dash')
    .pathTransitionDuration(reducedMotion() ? 0 : 1800)
    // Station dots and city labels
    .htmlLat('lat')
    .htmlLng('lng')
    .htmlAltitude(0.003)
    .htmlElement((m: object) => (m as Marker).el)
    .htmlTransitionDuration(0)
    .htmlElementVisibilityModifier((node, visible) => node.classList.toggle('earth-marker--behind', !visible))

  const scene = world.scene()
  // globe.gl creates route objects on a debounced update, so style them over the next frames.
  let styleFrames = 0
  scene.onBeforeRender = () => {
    if (styleFrames > 0 && styleFrames--) applyLineBlending(scene)
  }
  scene.add(createStarfield(world.getGlobeRadius() * 40))
  const light = createTravelingLight((lat, lng, alt) => world.getCoords(lat, lng, alt))
  scene.add(light.object)

  const controls = world.controls()
  controls.autoRotate = !reducedMotion()
  controls.autoRotateSpeed = 0.35
  // Rotation stops for good at the first touch.
  controls.addEventListener('start', () => (controls.autoRotate = false))
  controls.maxDistance = world.getGlobeRadius() * 6

  const setRoutes = (paths: RoutePath[]) => {
    world.pathsData(paths)
    styleFrames = 30
  }

  return { world, earth, light, controls, setRoutes }
}

export type World = ReturnType<typeof createWorld>
export type { GlobeInstance }
