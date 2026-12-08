import * as THREE from 'three'
import { readToken } from '../../lib/tokens'
import { directionTo, sunPosition } from './sun'

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    // World-space normal: the globe mesh is fixed, the camera orbits around it.
    vNormal = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D dayTexture;
  uniform sampler2D nightTexture;
  uniform vec3 sunDirection;
  uniform float alwaysDay;
  uniform vec3 lightsColor;
  uniform vec3 twilightColor;
  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vec3 day = texture2D(dayTexture, vUv).rgb;
    // Bright and vivid like a sunny satellite photo: lift the dark Blue Marble tones a little
    // (gamma), add some saturation and brightness.
    day = pow(day, vec3(0.85));
    float luma = dot(day, vec3(0.299, 0.587, 0.114));
    day = clamp(mix(vec3(luma), day, 1.18) * 1.12, 0.0, 1.0);
    // Dark, blue-dominated pixels are ocean: give them a clearer blue instead of near-black navy.
    float ocean = smoothstep(0.0, 0.08, day.b - day.r) * (1.0 - smoothstep(0.15, 0.35, luma));
    day += vec3(0.01, 0.045, 0.1) * ocean;

    // Night: land faintly visible in cool moonlight, city lights in warm yellow.
    float lights = texture2D(nightTexture, vUv).r;
    vec3 night = day * vec3(0.09, 0.11, 0.17) + lightsColor * pow(lights, 1.3) * 1.6;

    float sun = dot(normalize(vNormal), sunDirection);
    // Gentle shading towards the terminator, like real low sunlight.
    vec3 lit = day * mix(1.0, mix(0.86, 1.06, clamp(sun, 0.0, 1.0)), 1.0 - alwaysDay);
    // Soft twilight zone: a wide blend, with a warm tint on the land at dusk and dawn.
    float daylight = mix(smoothstep(-0.16, 0.22, sun), 1.0, alwaysDay);
    vec3 color = mix(night, lit, daylight);
    float dusk = (1.0 - abs(daylight * 2.0 - 1.0)) * (1.0 - alwaysDay);
    color += day * twilightColor * dusk * 0.35;

    gl_FragColor = vec4(color, 1.0);
  }
`

/** '#rrggbb' token → raw RGB (0…1) for a shader uniform. */
function tokenVec3(name: string): THREE.Vector3 {
  const n = parseInt(readToken(name).replace('#', ''), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

export interface EarthMaterial {
  material: THREE.ShaderMaterial
  /** Resolves once both textures are decoded. */
  ready: Promise<void>
  setTime: (date: Date) => void
  setAlwaysDay: (on: boolean) => void
}

/** NASA Blue Marble (day) blended with Black Marble (night) by the real position of the sun. */
export function createEarthMaterial(maxAnisotropy: number): EarthMaterial {
  const loader = new THREE.TextureLoader()
  const base = import.meta.env.BASE_URL
  const load = (file: string) =>
    new Promise<THREE.Texture>((resolve, reject) => {
      const texture = loader.load(`${base}textures/${file}`, () => resolve(texture), undefined, reject)
      texture.anisotropy = Math.min(4, maxAnisotropy)
    })
  const day = load('earth-day.webp')
  const night = load('earth-night.webp')

  const material = new THREE.ShaderMaterial({
    uniforms: {
      dayTexture: { value: null },
      nightTexture: { value: null },
      sunDirection: { value: new THREE.Vector3(...directionTo(sunPosition(new Date()))) },
      alwaysDay: { value: 0 },
      lightsColor: { value: tokenVec3('--color-night-lights') },
      twilightColor: { value: tokenVec3('--color-twilight') },
    },
    vertexShader,
    fragmentShader,
  })

  const ready = Promise.all([day, night]).then(([d, n]) => {
    material.uniforms.dayTexture.value = d
    material.uniforms.nightTexture.value = n
  })

  return {
    material,
    ready,
    setTime: (date) => material.uniforms.sunDirection.value.set(...directionTo(sunPosition(date))),
    setAlwaysDay: (on) => {
      material.uniforms.alwaysDay.value = on ? 1 : 0
    },
  }
}
