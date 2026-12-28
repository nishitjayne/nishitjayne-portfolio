/** The street has the real sun and the real weather of Mumbai, and its fireworks. Opening the water tank makes it rain, or stop. */
import { BufferAttribute, BufferGeometry, LineSegments, ShaderMaterial } from 'three'
import type { Outside } from '../../lib/weather.ts'
import { random } from '../scene/kit.ts'
import { smooth } from '../scene/path.ts'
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

const DIWALI = ['2027-10-29', '2028-10-17', '2029-11-05', '2030-10-26', '2031-11-14'] // as far ahead as I looked it up
/** The evenings on which the whole city lets off fireworks. */
export function feast(date = new Date()) {
  const there = new Date(date.getTime() + 330 * 6e4).toISOString() // India is 330 minutes ahead of Greenwich
  return /-12-31T(1[89]|2)|-01-01T/.test(there) || DIWALI.includes(there.slice(0, 10))
}

const asked: Record<string, number> = { day: 60, gold: 7, dusk: -3, night: -30, feast: -30 }
/** The sky the address asks for, as in /?sky=day or /?sky=day+rain. */
const wished = () => (typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('sky') ?? '').split(' ').filter(Boolean)
/** How many minutes the clock was wound on, how high the sun stands since then, and whether there are fireworks tonight. */
export const town = { ahead: 0, sun: undefined as number | undefined, party: wished().includes('feast') || feast() }
const sun = () => town.sun ?? wished().map((sky) => asked[sky]).find(Boolean) ?? sunHeight()
let pouring: boolean | undefined // as somebody wished; before that, as it really is
let real = { rain: 0, haze: 0, cloud: 0 }
/** Asks how it is over there. No answer, and the sky stays clear. */
export async function ask() {
  const there: Outside | null = wished()[0] ? null : await fetch('/weather').then((r) => r.json()).catch(() => null)
  if (!there) return
  real = there
  lines.chai[0] = `${there.degrees} degrees, and you want hot chai.`
}
const is = (what: keyof typeof real) => { if (town.sun !== undefined) return 0; const sky = wished(); return sky[0] ? +sky.includes(what) : real[what] }
/** The clock on the wall can be wound on by half a day: what looks like night becomes a clear day, and the other way round. */
export const wind = () => {
  const light = town.sun === undefined ? air.day.value > 0.35 : town.sun > 0
  town.ahead += 720
  town.sun = light ? -30 : 60
  pouring = undefined
  return light ? 'Half a day later. Good night.' : 'Half a day later. Here is the sun.'
}
/** Fireworks at once, so night falls. */
export const celebrate = () => { town.party = true; town.sun = 60; wind() }
export const open = () => { pouring = !(pouring ?? is('rain')); return pouring ? 'Baarish!' : 'Okay, okay. Tap closed.' }

const now = { day: 0, night: 1, rain: 0, haze: 0, cloud: 0 }
let first = true
/** Moves the light and the rain towards what they should be. */
export function weather(dt: number) {
  const { day, night } = lightAt(sun())
  const goal = { day, night, rain: +(pouring ?? is('rain')), haze: is('haze'), cloud: is('cloud') }
  // at once on the first picture, and for whoever asked for less motion
  for (const what of ['day', 'night', 'rain', 'haze', 'cloud'] as const) now[what] += (goal[what] - now[what]) * (first || !dt ? 1 : 1 - Math.exp(-dt * (what in real ? 0.9 : 1.6)))
  first = false
  return now
}
/** What is left of the day at a stop. The walk ends at night, whenever it began, unless somebody wound the clock: then it is as late everywhere as they wished. */
export const dayAt = (stop: number) => now.day * (town.sun === undefined ? 1 - smooth(0, 5, stop) : 1) * (1 - 0.45 * now.rain) * (1 - 0.25 * now.cloud)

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
        gl_FragColor = filmed(gl_FragColor);
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}
