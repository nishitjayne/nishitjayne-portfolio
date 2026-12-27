/**
 * The cat. One smooth body grown round a skeleton (scripts/cat.ts), so a step, a leap or a rest bends it the way a real one bends, and
 * over it fur: the same skin again and again, each time a little further out and with fewer hairs. It looks along x.
 */
import { BufferAttribute, Euler, InstancedBufferGeometry, Matrix4, Mesh, Sphere, Vector3 } from 'three'
import type { Point } from './kit.ts'
import { flatten } from './light.ts'
import { soft, type Look } from './soft.ts'

type Flat = [x: number, y: number]
export type Coat = [fur: string, stripes: string, /** chest, muzzle and paws */ pale: string]
export const CHARCOAL: Coat = ['#3b3c46', '#2b2c34', '#efe9de']
export const GINGER: Coat = ['#c07a3e', '#8f4f22', '#f3e6d2']
export const SILVER: Coat = ['#a3a2a4', '#6d6c72', '#f0eeea']

const TAU = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// the skeleton of a cat that stands: metres, seen from its right, with the ground at 0
const HIPS: Flat = [-0.17, 0.27]
const LOIN: Flat = [-0.055, 0.274]
const WITHERS: Flat = [0.118, 0.292]
const SKULL: Flat = [0.2, 0.37]
export const RUMP: Flat = [-0.222, 0.278]
export const EAR: Point = [0.232, 0.428, 0.0315]
export const EYE: Point = [0.274, 0.4, 0.0245]
/** shoulder, elbow, wrist, paw; and hip, knee, heel, paw */
export const FRONT: Flat[] = [[0.112, 0.262], [0.086, 0.176], [0.112, 0.074], [0.13, 0.012]]
export const HIND: Flat[] = [[-0.165, 0.252], [-0.114, 0.166], [-0.21, 0.094], [-0.172, 0.012]]
export const [LINKS, LINK] = [7, 0.043] // the tail

export const [PELVIS, CHEST, NECK, HEAD, EYES, EARS, LEGS] = [0, 1, 2, 3, 4, 5, 7]
/** Legs are counted front left, front right, hind left, hind right; each has three bones. */
export const leg = (i: number) => LEGS + i * 3
export const TAIL = leg(4)
export const BONES = TAIL + LINKS

/** Lengths are stored in steps of a twentieth of a millimetre. */
export const FINE = 20000
let grown: InstancedBufferGeometry | undefined
/** Unpacks the cat that scripts/cat.ts has grown: its skin, what every bit of it is made of, and which bones hold it. */
export function wear(file: Uint8Array) {
  const n = new DataView(file.buffer, file.byteOffset).getUint32(0, true)
  let from = 4
  const column = (long: number, put: (i: number, v: number) => void) => {
    let v = 0
    for (let i = 0; i < long; i++) { v = (v + file[from + i] + file[from + long + i] * 256) & 65535; put(i, (v << 16) >> 16) }
    from += long * 2
  }
  /** `wide` columns side by side, `room` places a corner */
  const all = <T extends Float32Array | Int8Array | Uint8Array>(to: T, wide: number, room: number, per = 1) => { for (let k = 0; k < wide; k++) column(n, (i, v) => { to[i * room + k] = v / per }); return to }
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(all(new Float32Array(n * 3), 3, 3, FINE), 3))
  g.setAttribute('uv', new BufferAttribute(all(new Float32Array(n * 2), 1, 2, FINE), 2)) // how long the fur is
  g.setAttribute('normal', new BufferAttribute(all(new Int8Array(n * 4), 3, 4), 4, true))
  g.setAttribute('tint', new BufferAttribute(all(new Uint8Array(n * 4), 4, 4), 4, true))
  g.setAttribute('bone', new BufferAttribute(all(new Uint8Array(n * 4), 4, 4), 4))
  g.setAttribute('hold', new BufferAttribute(all(new Uint8Array(n * 4), 4, 4), 4, true))
  const index = new Uint16Array((file.length - from) / 2)
  column(index.length, (i, v) => { index[i] = v })
  g.setIndex(new BufferAttribute(index, 1))
  g.boundingSphere = new Sphere(new Vector3(0, 0.25, 0), 0.75)
  return (grown = g)
}
/** A set waits for this before it calls `cat`. */
export const fetchCat = async () => grown ?? wear(await flatten(await (await fetch('/light/cat.gz')).arrayBuffer()))

/** Everything that can bend, as plain numbers, so two poses can be mixed. Angles are in radians, up is more. */
export type Pose = {
  /** where the hips are, next to standing, and how they and the back are tipped */
  hips: [x: number, y: number, tip: number]
  back: number
  neck: number
  head: [nod: number, look: number, tilt: number]
  /** where each paw is, and how its foot is turned */
  paws: [x: number, y: number, turn: number][]
  /** each link of the tail: how far up it points, and how far round to the left */
  tail: [up: number, round: number][]
  /** 1 is open */
  eyes: number
  ears: [left: number, right: number]
}
const flat = (p: Pose) => [...p.hips, p.back, p.neck, ...p.head, ...p.paws.flat(), ...p.tail.flat(), p.eyes, ...p.ears]
/** A pose on the way from one to another. */
export function between(a: Pose, b: Pose, t: number): Pose {
  const to = flat(b)
  const n = flat(a).map((v, i) => mix(v, to[i], t))
  const take = (k: number) => n.splice(0, k) as never
  return { hips: take(3), back: take(1)[0], neck: take(1)[0], head: take(3), paws: a.paws.map(() => take(3)), tail: a.tail.map(() => take(2)), eyes: take(1)[0], ears: take(2) }
}
const curl = (up: number[], round: (i: number) => number = () => 0) => up.map((u, i) => [u, round(i)] as [number, number])

export const STAND: Pose = {
  hips: [0, 0, 0], back: 0, neck: 0, head: [0, 0, 0],
  paws: [[0.13, 0.012, 0], [0.13, 0.012, 0], [-0.172, 0.012, 0], [-0.172, 0.012, 0]],
  tail: curl([0.4, 0.95, 1.3, 1.5, 1.6, 1.75, 2]), eyes: 1, ears: [0, 0],
}
export const SIT: Pose = {
  hips: [0.062, -0.192, 0.98], back: 0.64, neck: 0.56, head: [0.03, 0, 0],
  paws: [[0.122, 0.012, -0.05], [0.112, 0.012, -0.05], [0.036, 0.012, 0.9], [0.028, 0.012, 0.9]],
  tail: curl([-0.25, -0.1, 0, 0, 0, 0.04, 0.1], (i) => [0.4, 1.05, 1.7, 2.3, 2.8, 3.1, 3.4][i]), eyes: 1, ears: [0, 0],
}
export const LEAP: Pose = {
  hips: [-0.01, 0, -0.14], back: 0.16, neck: -0.1, head: [0.08, 0, 0],
  paws: [[0.33, 0.21, 1.25], [0.3, 0.17, 1.05], [-0.39, 0.16, -1.15], [-0.36, 0.12, -1]],
  tail: curl([0.15, 0.3, 0.5, 0.72, 0.9, 1, 1]), eyes: 1, ears: [0, 0],
}

/** How far it gets with one full turn of its legs, in metres, at so many metres a second. */
export const stride = (pace: number) => (pace < 1.8 ? mix(0.36, 0.82, pace / 1.8) : mix(0.82, 1.5, clamp((pace - 1.8) / 2.7)))
/** One moment on the way: a walk, then a trot, then a gallop. `turn` counts strides. A paw that is down stays where it is on the ground. */
export function walk(turn: number, pace: number): Pose {
  const [run, dash] = [step(0.7, 1.7, pace), step(2.2, 3.6, pace)]
  const down = clamp(0.3 / stride(pace), 0.2, 0.66) // the share of a stride that a paw stands
  const reach = (stride(pace) * down) / 2
  const starts = [mix(0.25, 0.5, run), mix(0.75, mix(1, 0.62, dash), run), 0, mix(0.5, 0.12, dash)]
  const paws = starts.map((start, i): Pose['paws'][0] => {
    const front = i < 2
    const p = (((turn + start) % 1) + 1) % 1
    const [mid, land, leave] = front ? [0.124, 0.3, -0.6] : [-0.165, 0.12, -0.7]
    if (p < down) { const s = p / down; return [mid + reach - 2 * reach * s, 0.012, mix(land, leave, s * s)] }
    const s = (p - down) / (1 - down)
    const lift = Math.sin(Math.PI * s ** 0.8)
    return [mix(mid - reach, mid + reach, step(0, 1, s)) - Math.sin(s * TAU) * 0.085 * dash, 0.012 + lift * (front ? 0.045 : 0.036) * (1 + run * 0.7), mix(leave, land, step(0, 1, s)) - lift * (front ? 0.75 : 0.4)]
  })
  const bob = Math.cos(turn * TAU * 2) * mix(0.0025, 0.008, run) * (1 - dash)
  const arch = Math.cos((turn - 0.92) * TAU) * dash // in a gallop the back bends like a bow: legs gathered, legs stretched
  const roll = Math.sin(turn * TAU * 2) * 0.02 * (1 - dash)
  return {
    hips: [0, -0.014 - run * 0.008 + bob + dash * (0.012 + 0.016 * Math.cos((turn - 0.42) * 2 * TAU)), roll + arch * 0.24], back: roll - arch * 0.16,
    neck: mix(-0.1, -0.3, run) - bob * 5 + arch * 0.08, head: [-0.02, 0, 0], paws,
    tail: curl([0.75, 1.1, 1.35, 1.45, 1.5, 1.6, 1.8].map((up, i) => mix(up, [0.35, 0.3, 0.24, 0.24, 0.3, 0.42, 0.6][i], run) + Math.sin(turn * TAU - i * 0.8) * 0.03 * i * run), (i) => Math.sin(turn * TAU - i * 0.55) * 0.035 * i), eyes: 1, ears: [-0.12 * dash, -0.12 * dash],
  }
}

/** Now and then, for a moment: 0, and up to 1 in the middle of it. */
const pulse = (time: number, every: number, long: number) => { const t = time % every; return t < long ? Math.sin((t / long) * Math.PI) : 0 }
/** What a cat does when it does nothing: it breathes, blinks, and its ears and the end of its tail think for themselves. */
export function idle(p: Pose, time: number): Pose {
  const flick = pulse(time, 5.3, 0.16) + pulse(time + 0.22, 5.3, 0.16)
  return {
    ...p, back: p.back + Math.sin(time * 2.1) * 0.006, eyes: p.eyes * (1 - Math.max(pulse(time, 3.7, 0.2), pulse(time + 1.1, 9.1, 0.2))),
    ears: [p.ears[0] + flick * 0.4, p.ears[1] + pulse(time + 2, 7.9, 0.18) * 0.4],
    tail: p.tail.map(([up, round], i) => [up + pulse(time + 1, 4.3, 0.9) * 0.07 * i * i * 0.25, round + Math.sin(time * 0.9 - i * 0.5) * 0.035 * i]),
  }
}

const [from, to, turned, m] = [new Vector3(), new Vector3(), new Euler(0, 0, 0, 'YZX'), new Matrix4()]
const spin = (a: number, [x, y]: Flat): Flat => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
const less = (a: Flat, b: Flat): Flat => [a[0] - b[0], a[1] - b[1]]
const more = (a: Flat, b: Flat): Flat => [a[0] + b[0], a[1] + b[1]]
const angle = ([x, y]: Flat) => Math.atan2(y, x)
const moved = (by: Matrix4, p: Point) => new Vector3(...p).applyMatrix4(by).toArray() as Point

/** Turns a pose into one matrix for every bone. The legs find their own way from the hips and shoulders to the paws. */
function bend(p: Pose, bones: Float32Array) {
  const set = (bone: number, rest: Point, now: Point, z: number, y = 0, x = 0, after?: Matrix4) => {
    from.set(...rest).applyMatrix4(m.makeRotationFromEuler(turned.set(x, y, z)))
    m.setPosition(to.set(...now).sub(from))
    if (after) m.premultiply(after)
    m.toArray(bones, bone * 16)
    return m
  }
  const hips = more(HIPS, [p.hips[0], p.hips[1]])
  const loin = more(hips, spin(p.hips[2], less(LOIN, HIPS)))
  const withers = more(loin, spin(p.back, less(WITHERS, LOIN)))
  set(PELVIS, [...HIPS, 0], [...hips, 0], p.hips[2])
  set(CHEST, [...LOIN, 0], [...loin, 0], p.back)
  const [nod, look, tilt] = p.head
  const skull = moved(set(NECK, [...WITHERS, 0], [...withers, 0], p.neck, look * 0.35), [...SKULL, 0])
  const head = set(HEAD, [...SKULL, 0], skull, nod, look, tilt).clone()
  m.makeTranslation(0, EYE[1] * (1 - p.eyes), 0).scale(to.set(1, p.eyes, 1)).premultiply(head).toArray(bones, EYES * 16)
  for (const [i, s] of [[0, 1], [1, -1]]) { const ear: Point = [EAR[0], EAR[1], EAR[2] * s]; set(EARS + i, ear, ear, 0, p.ears[i] * s, p.ears[i] * s, head) }

  p.paws.forEach(([x, y, turn], i) => {
    const [top, knee, ankle, paw] = i < 2 ? FRONT : HIND
    let start = i < 2 ? more(loin, spin(p.back, less(top, LOIN))) : more(hips, spin(p.hips[2], less(top, HIPS)))
    // a cat's shoulders glide along its ribs, which is what makes its walk look the way it does
    if (i < 2) start = more(start, [clamp((x - start[0]) * 0.24, -0.04, 0.04), 0])
    const [a, b] = [Math.hypot(...less(knee, top)), Math.hypot(...less(ankle, knee))]
    const way = less(more([x, y], spin(turn, less(ankle, paw))), start)
    const d = clamp(Math.hypot(...way), Math.abs(a - b) + 0.004, a + b - 0.0015)
    const first = angle(way) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) * (i < 2 ? -1 : 1)
    const joint = more(start, [Math.cos(first) * a, Math.sin(first) * a])
    const end = more(start, [Math.cos(angle(way)) * d, Math.sin(angle(way)) * d])
    set(leg(i), [...top, 0], [...start, 0], first - angle(less(knee, top)))
    set(leg(i) + 1, [...knee, 0], [...joint, 0], angle(less(end, joint)) - angle(less(ankle, knee)))
    set(leg(i) + 2, [...ankle, 0], [...end, 0], turn)
  })

  let link = [...more(hips, spin(p.hips[2], less(RUMP, HIPS))), 0] as Point
  p.tail.forEach(([up, round], i) => {
    const rest: Point = [RUMP[0] - i * LINK, RUMP[1], 0]
    link = moved(set(TAIL + i, rest, link, -up, round), [rest[0] - LINK, rest[1], 0])
  })
}

/** A cat. Put `mesh` in the set, and give it a pose whenever that changes. A `carved` one is painted wood, without fur. */
/** How a cat with this many layers of fur is painted, for the graphics card to get ready for (bits.ts). */
export const fur = (layers: number): Look => ({ cat: { bones: new Float32Array(BONES * 16), coat: CHARCOAL, layers } })

export function cat(coat: Coat, lamps: [at: Point, color: string, power: number][], start: Pose, carved = false) {
  const bones = new Float32Array(BONES * 16)
  const pose = (p: Pose) => bend(p, bones)
  pose(start)
  const { index, attributes, boundingSphere } = grown! // every cat is the same cat, in a coat of its own
  const g = Object.assign(new InstancedBufferGeometry(), { index, attributes, boundingSphere, instanceCount: carved ? 1 : 9 })
  return { mesh: new Mesh(g, soft({ lamps, cat: { bones, coat, layers: g.instanceCount } })), pose }
}
