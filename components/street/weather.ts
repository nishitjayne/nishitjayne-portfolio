/** The street has the real sun and the real weather of Mumbai. Opening the water tank makes it rain, or stop. */
import { BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial } from 'three'
import type { Outside } from '../../lib/weather.ts'
import { random } from '../scene/kit.ts'
import { air, GLSL } from '../scene/soft.ts'
import { lines } from './lines.ts'

const RAD = Math.PI / 180
/** How high the sun stands over Mumbai, in degrees; below 0 it has set. Good to about half a degree. */
export function sunHeight(date = new Date()) {
  const days = date.getTime() / 864e5 - 10957.5 // since noon on the first day of 2000, in Greenwich
  const mean = (357.529 + 0.98560028 * days) * RAD
  const along = (280.459 + 0.98564736 * days + 1.915 * Math.sin(mean) + 0.02 * Math.sin(2 * mean)) * RAD
  const tilt = 23.439 * RAD
  const up = Math.asin(Math.sin(tilt) * Math.sin(along))
  const right = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along))
  const turn = (280.46061837 + 360.98564736629 * days + 72.8777) * RAD - right
  const at = 19.076 * RAD
  return Math.asin(Math.sin(at) * Math.sin(up) + Math.cos(at) * Math.cos(up) * Math.cos(turn)) / RAD
}
const span = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
/** What the sun's height means for the picture: how much of it is day, and how far the night has come. */
export const lightAt = (height: number) => ({ day: span(-3, 24, height) ** 0.7, night: span(-3, -14, height) })

const asked: Record<string, number> = { day: 60, gold: 7, dusk: -3, night: -30 }
const sky = () => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('sky'))
let wound = false
let pouring: boolean | undefined // as somebody wished; before that, as it really is
let real: Outside | null = null
/** Asks how it is over there. No answer, or a wished-for sky in the address, and the sky stays clear. */
export async function ask() {
  if (sky()) return
  real = await fetch('/weather').then((r) => r.json()).catch(() => null)
  if (real) lines.chai[0] = `${real.degrees} degrees out, and you want hot chai.`
}
/** The clock on the wall can be wound on by half a day, and back. */
export const wind = () => { wound = !wound; return wound ? 'Half a day later.' : 'And back to the real time.' }
export const open = () => { pouring = !(pouring ?? !!real?.rain); return pouring ? 'Baarish!' : 'Okay, okay. Tap closed.' }

const now = { day: 0, night: 1, rain: 0, haze: 0, cloud: 0, first: true }
/** Moves the light and the rain towards what they should be. `on` is how far down the street the visitor is: the walk ends at night, whenever it began. */
export function weather(dt: number, on: number) {
  const word = sky()
  const sun = asked[word ?? ''] ?? sunHeight()
  const goal = lightAt(wound ? -sun || 1 : sun)
  const k = now.first || !dt ? 1 : 1 - Math.exp(-dt * 1.6)
  now.first = false
  now.day += (goal.day - now.day) * k
  now.night += (goal.night - now.night) * k
  const slowly = 1 - Math.exp(-dt * 0.9)
  now.rain += ((pouring === undefined ? (word === 'rain' ? 1 : (real?.rain ?? 0)) : +pouring) - now.rain) * slowly
  now.haze += ((real?.haze ?? 0) - now.haze) * slowly
  now.cloud += ((real?.cloud ?? 0) - now.cloud) * slowly
  return { day: now.day * (1 - on * on * (3 - 2 * on)) * (1 - 0.45 * now.rain) * (1 - 0.25 * now.cloud), night: now.night, rain: now.rain, haze: now.haze, cloud: now.cloud }
}

/** Streaks that fall in a box round the visitor. Each knows only where it began; the graphics card does the rest. */
export function rain() {
  const n = 2600
  const rnd = random(9)
  const seed = new Float32Array(n * 6)
  const end = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) { const s = [rnd(), rnd(), rnd()]; seed.set([...s, ...s], i * 6); end[i * 2 + 1] = 1 }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(seed, 3)).setAttribute('end', new BufferAttribute(end, 1))
  const mesh = new LineSegments(g, new ShaderMaterial({
    uniforms: { ...air },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float end;
      uniform float time;
      uniform float rain;
      varying float vSee;
      void main() {
        vec3 room = vec3(26., 13., 17.);
        vec3 at = position * room;
        at.y = mod(at.y - time * (11. + position.x * 4.), room.y);
        at.x = mod(at.x - cameraPosition.x + at.y * .07, room.x) - room.x * .5 + cameraPosition.x;
        at.z -= 3.5;
        at += end * vec3(.028, .42 + position.z * .2, 0.);
        vSee = rain * (1. - end) * (.35 + .65 * position.z) * step(fract(position.x * 7.3 + position.z), rain);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying float vSee;
      ${GLSL}
      void main() {
        gl_FragColor = vec4(mix(vec3(.62, .70, .86), vec3(.75, .8, .86), day), vSee * .8);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}
