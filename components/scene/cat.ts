/**
 * The cat. One smooth body grown round a skeleton, so a step, a leap or a rest bends it the way a real one bends, and
 * over it fur: the same skin again and again, each time a little further out and with fewer hairs. It looks along x.
 */
import { BufferAttribute, CatmullRomCurve3, Euler, InstancedBufferGeometry, Matrix4, Mesh, Sphere, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { MADE_OF, type Material, type Point } from './kit.ts'
import { soft } from './soft.ts'

type Flat = [x: number, y: number]
export type Coat = [fur: string, stripes: string, /** chest, muzzle and paws */ pale: string]
export const CHARCOAL: Coat = ['#3b3c46', '#2b2c34', '#efe9de']
export const GINGER: Coat = ['#c07a3e', '#8f4f22', '#f3e6d2']
export const SILVER: Coat = ['#a3a2a4', '#6d6c72', '#f0eeea']

const TAU = Math.PI * 2
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// the skeleton of a cat that stands: metres, seen from its right, with the ground at 0
const HIPS: Flat = [-0.17, 0.27]
const LOIN: Flat = [-0.055, 0.274]
const WITHERS: Flat = [0.118, 0.292]
const SKULL: Flat = [0.2, 0.37]
const RUMP: Flat = [-0.222, 0.278]
const EAR: Point = [0.232, 0.428, 0.0315]
const EYE: Point = [0.274, 0.4, 0.0245]
/** shoulder, elbow, wrist, paw; and hip, knee, heel, paw */
const FRONT: Flat[] = [[0.112, 0.262], [0.086, 0.176], [0.112, 0.074], [0.13, 0.012]]
const HIND: Flat[] = [[-0.165, 0.252], [-0.114, 0.166], [-0.21, 0.094], [-0.172, 0.012]]
const [LINKS, LINK] = [7, 0.043] // the tail

const [PELVIS, CHEST, NECK, HEAD, EYES, EARS, LEGS] = [0, 1, 2, 3, 4, 5, 7]
/** Legs are counted front left, front right, hind left, hind right; each has three bones. */
const leg = (i: number) => LEGS + i * 3
const TAIL = leg(4)
const BONES = TAIL + LINKS

/** The rounded rods the skin is wrapped round. `soft` is how gently one flows into those before it, `thin` squeezes it from both sides. */
type Rod = { a: Point; b: Point; r: [number, number]; bone: number; soft: number; hair: number; thin?: number }
const RODS = ([
  { a: [-0.184, 0.262, 0], b: [-0.07, 0.267, 0], r: [0.058, 0.061], bone: PELVIS, soft: 0.04, hair: 0.012, thin: 1.14 },
  { a: [-0.07, 0.265, 0], b: [0.045, 0.253, 0], r: [0.062, 0.07], bone: CHEST, soft: 0.05, hair: 0.012, thin: 1.16 },
  { a: [0.045, 0.253, 0], b: [0.126, 0.268, 0], r: [0.07, 0.056], bone: CHEST, soft: 0.04, hair: 0.012, thin: 1.12 },
  { a: [0.106, 0.297, 0], b: [0.198, 0.366, 0], r: [0.052, 0.042], bone: NECK, soft: 0.05, hair: 0.012 },
  { a: [0.17, 0.322, 0], b: [0.158, 0.264, 0], r: [0.032, 0.03], bone: CHEST, soft: 0.045, hair: 0.017 }, // the bib
  { a: [...FRONT[0], 0.036], b: [...FRONT[1], 0.043], r: [0.04, 0.026], bone: leg(0), soft: 0.035, hair: 0.008 },
  { a: [...FRONT[1], 0.043], b: [...FRONT[2], 0.042], r: [0.0245, 0.0165], bone: leg(0) + 1, soft: 0.016, hair: 0.006 },
  { a: [...FRONT[2], 0.042], b: [0.12, 0.024, 0.042], r: [0.0165, 0.016], bone: leg(0) + 2, soft: 0.01, hair: 0.004 },
  { a: [0.121, 0.0185, 0.042], b: [0.143, 0.0155, 0.042], r: [0.0185, 0.016], bone: leg(0) + 2, soft: 0.014, hair: 0.003, thin: 0.88 },
  { a: [-0.166, 0.25, 0.028], b: [...HIND[1], 0.046], r: [0.06, 0.037], bone: leg(2), soft: 0.045, hair: 0.01 },
  { a: [...HIND[1], 0.046], b: [...HIND[2], 0.044], r: [0.033, 0.0165], bone: leg(2) + 1, soft: 0.024, hair: 0.007 },
  { a: [...HIND[2], 0.044], b: [-0.185, 0.024, 0.044], r: [0.0165, 0.015], bone: leg(2) + 2, soft: 0.012, hair: 0.004 },
  { a: [-0.186, 0.018, 0.044], b: [-0.158, 0.0155, 0.044], r: [0.018, 0.016], bone: leg(2) + 2, soft: 0.014, hair: 0.003, thin: 0.88 },
  { a: [RUMP[0] + 0.03, RUMP[1], 0], b: [RUMP[0] - LINKS * LINK, RUMP[1], 0], r: [0.021, 0.0125], bone: TAIL, soft: 0.022, hair: 0.014 },
  { a: [0.229, 0.398, 0], b: [0.24, 0.398, 0], r: [0.049, 0.049], bone: HEAD, soft: 0.03, hair: 0.006, thin: 0.95 },
  { a: [0.244, 0.38, 0.022], b: [0.25, 0.377, 0.026], r: [0.03, 0.03], bone: HEAD, soft: 0.022, hair: 0.01 }, // the cheeks
  { a: [0.27, 0.376, 0.007], b: [0.2925, 0.37, 0.009], r: [0.0215, 0.0155], bone: HEAD, soft: 0.016, hair: 0.002 },
  { a: [0.256, 0.406, 0], b: [0.298, 0.382, 0], r: [0.018, 0.0095], bone: HEAD, soft: 0.014, hair: 0.0015 },
  { a: [0.28, 0.3575, 0], b: [0.284, 0.357, 0], r: [0.0125, 0.0125], bone: HEAD, soft: 0.01, hair: 0.003 },
] as Rod[]).map(({ a, b, thin = 1, ...rod }) => { const d = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * thin]; return { ...rod, a, thin, d, per: 1 / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2) } })

/** The way from the middle of a rod to a point, and how far that point is above its surface. */
const off = [0, 0, 0]
function above({ a, d, per, r, thin }: (typeof RODS)[number], x: number, y: number, z: number) {
  const [px, py, pz] = [x - a[0], y - a[1], (z - a[2]) * thin]
  const t = clamp((px * d[0] + py * d[1] + pz * d[2]) * per)
  off[0] = px - d[0] * t; off[1] = py - d[1] * t; off[2] = pz - d[2] * t
  return Math.sqrt(off[0] ** 2 + off[1] ** 2 + off[2] ** 2) - r[0] - (r[1] - r[0]) * t
}
/** How far a point is from the skin, less than nothing inside, and in `out` the way out. The cat is the same on both sides. */
const out = [0, 0, 0]
function skin(x: number, y: number, z: number) {
  const side = z < 0 ? -1 : 1
  let d = 9
  for (const rod of RODS) {
    const e = above(rod, x, y, z * side)
    const share = clamp(0.5 + (0.5 * (d - e)) / rod.soft)
    if (!share) continue
    const long = e + rod.r[0] || 1
    for (let i = 0; i < 3; i++) out[i] = mix(out[i], off[i] / long, share)
    d = mix(d, e, share) - rod.soft * share * (1 - share)
  }
  out[2] *= side
  const long = Math.hypot(...out)
  for (let i = 0; i < 3; i++) out[i] /= long
  return d
}
/** The nearest spot on the skin, or a little above it. */
function onto(p: Point, up = 0) {
  for (let i = 0; i < 3; i++) { const d = skin(...p) - up; for (let k = 0; k < 3; k++) p[k] -= out[k] * d }
  return p
}

type Shape = { at: ArrayLike<number>; face: ArrayLike<number>; index: ArrayLike<number> }
/** Wraps the skin: a net of small squares, finer at the head and the paws. */
function wrap(): Shape {
  const line = (from: number, ...parts: [to: number, cell: number][]) => parts.reduce((all, [to, cell]) => { while (all.at(-1)! < to) all.push(all.at(-1)! + cell); return all }, [from])
  const half = line(0, [0.092, 0.0086])
  const axes = [line(-0.552, [0.15, 0.0125], [0.32, 0.0068]), line(-0.012, [0.03, 0.0075], [0.31, 0.0125], [0.46, 0.0068]), [...half.slice(1).reverse().map((v) => -v), ...half]]
  const [nx, ny, nz] = axes.map((a) => a.length)
  const id = (i: number, j: number, k: number) => (k * ny + j) * nx + i
  const far = new Float32Array(nx * ny * nz)
  for (let k = half.length - 1; k < nz; k++) for (let j = 0; j < ny; j++) {
    let [d, clear] = [0, -9]
    for (let i = 0; i < nx; i++) {
      // high above the skin there is nothing to find for a while
      if (axes[0][i] > clear) { d = skin(axes[0][i], axes[1][j], axes[2][k]); clear = axes[0][i] + Math.abs(d) * 0.8 }
      far[id(i, j, k)] = far[id(i, j, nz - 1 - k)] = d
    }
  }
  const [at, face, index]: number[][] = [[], [], []]
  const own = new Int32Array(far.length).fill(-1)
  const next = [1, nx, nx * ny]
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const me = id(i, j, k)
    // the middle of all places where the skin cuts an edge of this little box, then pulled right onto the skin
    const p = [0, 0, 0]
    let cuts = 0
    for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) {
      const [b, e] = [(a + 1) % 3, (a + 2) % 3]
      const from = me + (c & 1) * next[b] + (c >> 1) * next[e]
      const [s, t] = [far[from], far[from + next[a]]]
      if (s < 0 === t < 0) continue
      p[a] += s / (s - t); p[b] += c & 1; p[e] += c >> 1
      cuts++
    }
    if (!cuts) continue
    own[me] = at.length / 3
    at.push(...onto([i, j, k].map((n, a) => mix(axes[a][n], axes[a][n + 1], p[a] / cuts)) as Point))
    face.push(...out)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const me = id(i, j, k)
    for (let a = 0; a < 3; a++) {
      const [s, t] = [far[me], far[me + next[a]]]
      if (s < 0 === t < 0) continue
      const [b, e] = [next[(a + 1) % 3], next[(a + 2) % 3]]
      const [w, x, y, z] = [own[me], own[me - b], own[me - b - e], own[me - e]]
      if (s < 0) index.push(w, x, y, w, y, z); else index.push(w, y, x, w, z, y)
    }
  }
  return { at, face, index }
}

type Hold = [bone: number, share: number][]
/** Whoever is close holds on, so what lies between two bones is shared by both. Also how long the hairs are there. */
function grip(x: number, y: number, z: number): { hold: Hold; hair: number } {
  const share = new Map<number, number>()
  const give = (bone: number, v: number) => share.set(bone, Math.max(share.get(bone) ?? 0, v))
  let [hair, all] = [0, 0]
  for (const rod of RODS) {
    const w = Math.exp(-Math.max(0, above(rod, x, y, Math.abs(z)) + 0.004) / 0.0085)
    hair += rod.hair * w
    all += w
    if (rod.bone < LEGS) give(rod.bone, w)
    else if (rod.bone < TAIL) { const left = step(-0.022, 0.022, z); give(rod.bone, w * left); give(rod.bone + 3, w * (1 - left)) }
    else {
      const u = clamp((RUMP[0] - x) / LINK - 0.5, 0, LINKS - 1)
      const i = Math.min(LINKS - 2, Math.floor(u))
      give(TAIL + i, w * (1 - step(0, 1, u - i)))
      give(TAIL + i + 1, w * step(0, 1, u - i))
    }
  }
  return { hold: [...share], hair: hair / all }
}

/** Where the coat is pale, and where it is striped: chest, muzzle and paws in white, faint rings round the rest. */
function coat(x: number, y: number, z: number): Point {
  const q = Math.abs(z)
  const ball = (a: Point, r: number) => 1 - step(r - 0.009, r + 0.009, Math.hypot(x - a[0], y - a[1], q - a[2]))
  const throat = clamp((x - 0.18) / 0.09)
  const pale = Math.max(
    ball([0.182, 0.268, 0], 0.056), ball([0.196, 0.306, 0], 0.036),
    x > 0.17 && x < 0.285 ? 1 - step(0.026, 0.04, Math.hypot(y - mix(0.3, 0.342, throat), q)) : 0,
    ball([0.3, 0.366, 0.008], 0.024),
    x > 0.25 ? 1 - step(-0.002, 0.005, q - (0.427 - y) * 0.2) : 0, // the blaze between the eyes
    1 - step(x > 0 ? 0.036 : 0.05, x > 0 ? 0.052 : 0.068, y),
    (1 - step(0.19, 0.215, y)) * (1 - step(0.02, 0.045, q)) * step(-0.13, -0.03, x),
    1 - step(RUMP[0] - LINKS * LINK + 0.018, RUMP[0] - LINKS * LINK + 0.034, x),
  )
  const ring = x < RUMP[0] - 0.02 ? Math.sin(x * 135) : y < 0.19 ? Math.sin(y * 175 + 1) : x > 0.2 ? Math.sin(z * 260 + 1.57) * step(0.405, 0.43, y) : Math.sin(x * 92 + Math.sin(y * 32) * 1.5)
  return [pale, step(-0.1, 0.7, ring), 1 - 0.2 * step(0.3, 0.335, y) * (x < 0.18 ? 1 : 0)]
}

let grown: InstancedBufferGeometry | undefined
/** The whole cat at rest: its skin, what every bit of it is made of, and which bones hold it. Grown once, worn by all. */
function grow() {
  const [at, face, tint, bone, hold, hairs, index]: number[][] = [[], [], [], [], [], [], []]
  const add = (s: Shape, of: Material, ink: (x: number, y: number, z: number, i: number) => ArrayLike<number>, held?: number) => {
    const from = at.length / 3
    for (let i = 0; i < s.at.length / 3; i++) {
      const [x, y, z] = [s.at[i * 3], s.at[i * 3 + 1], s.at[i * 3 + 2]]
      const g = held === undefined ? grip(x, y, z) : { hold: [[held, 1]] as Hold, hair: of === 'fur' ? 0.003 : 0 }
      const four = g.hold.sort((a, b) => b[1] - a[1]).slice(0, 4)
      const all = four.reduce((sum, [, w]) => sum + w, 0)
      at.push(x, y, z)
      face.push(s.face[i * 3], s.face[i * 3 + 1], s.face[i * 3 + 2], 0)
      const c = ink(x, y, z, i)
      tint.push(c[0], c[1], c[2], MADE_OF.indexOf(of) / 255)
      hairs.push(g.hair, 0)
      for (let n = 0; n < 4; n++) { bone.push(four[n]?.[0] ?? 0); hold.push((four[n]?.[1] ?? 0) / all) }
    }
    for (let i = 0; i < s.index.length; i++) index.push(from + s.index[i])
  }
  const shape = (g: BufferGeometry): Shape => ({ at: g.attributes.position.array, face: g.attributes.normal.array, index: g.index!.array })
  add(wrap(), 'fur', coat)

  for (const s of [-1, 1]) {
    // ears: a curled leaf, fur outside and skin inside
    const ear = new Matrix4().makeRotationFromEuler(new Euler(s * 0.36, s * -0.62, -0.12, 'YXZ')).setPosition(EAR[0], EAR[1], EAR[2] * s)
    const v = new Vector3()
    const [rows, cols] = [6, 10]
    for (const inside of [0, 1]) {
      const leaf: Record<keyof Shape, number[]> = { at: [], face: [], index: [] }
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
        const [up, a] = [i / rows, (j / cols - 0.5) * 3.7]
        const r = 0.0275 * (1 - up) ** 0.6 - inside * 0.0016
        leaf.at.push(...v.set(-Math.cos(a) * r * 0.62 - up * 0.003, up * 0.05 - 0.009, Math.sin(a) * r).applyMatrix4(ear))
        leaf.face.push(...v.set(-Math.cos(a), 0.3, Math.sin(a)).multiplyScalar(inside ? -1 : 1).normalize().transformDirection(ear))
        const p = i * (cols + 1) + j
        if (i < rows && j < cols) for (const n of inside === (s > 0 ? 1 : 0) ? [p, p + 1, p + cols + 1, p + 1, p + cols + 2, p + cols + 1] : [p, p + cols + 1, p + 1, p + 1, p + cols + 1, p + cols + 2]) leaf.index.push(n)
      }
      const edge = (i: number) => Math.max(step(0.5, 1, Math.abs((i % (cols + 1)) / cols - 0.5) * 2), step(0.5, 1, i / (rows * (cols + 1))))
      add(leaf, inside ? 'plain' : 'fur', inside ? (_x, _y, _z, i) => [mix(0.62, 0.2, edge(i)), mix(0.43, 0.19, edge(i)), mix(0.41, 0.21, edge(i))] : () => [0, 0.4, 0.9], s > 0 ? EARS : EARS + 1)
    }
    // eyes: an iris with an upright pupil behind a dark lid, and a spark of light
    const sees = new Vector3(0.86, 0.06, 0.5 * s).normalize()
    const aside = new Vector3(-sees.z * s, 0.28, sees.x * s).addScaledVector(sees, -0.28 * sees.y).normalize()
    const high = new Vector3().crossVectors(aside, sees).multiplyScalar(s)
    const r = 0.0148
    const centre = new Vector3(EYE[0], EYE[1], EYE[2] * s)
    centre.addScaledVector(sees, -0.0082 - skin(...(centre.toArray() as Point)))
    const cap = new SphereGeometry(r, 24, 9, 0, TAU, 0, 1.25).applyMatrix4(new Matrix4().makeBasis(aside, sees, high))
    add(shape(cap.translate(...(centre.toArray() as Point))), 'metal', (x, y, z) => {
      v.set(x, y, z).sub(centre).divideScalar(r)
      const [u, w] = [v.dot(aside), v.dot(high)]
      const lid = step(0.0, 0.1, Math.abs(w) - 0.66 * Math.sqrt(Math.max(0, 1 - (u / 0.86) ** 2)))
      const dark = Math.max(lid, 1 - step(0.8, 1.15, Math.hypot(u / 0.27, w / 0.6)))
      const ring = step(0.2, 0.75, Math.hypot(u, w))
      return [mix(mix(0.8, 0.5, ring), 0.05, dark), mix(mix(0.78, 0.56, ring), 0.05, dark), mix(mix(0.3, 0.2, ring), 0.07, dark)]
    }, EYES)
    const spark = new SphereGeometry(0.0021, 7, 5).translate(...(centre.clone().addScaledVector(sees, r * 0.93).addScaledVector(high, 0.0044).addScaledVector(aside, -0.003).toArray() as Point))
    add(shape(spark), 'glow', () => [0.85, 0.85, 0.8], EYES)
    // one half of the mouth
    const lip = ([[0.31, 0.3745, 0], [0.309, 0.3665, 0], [0.304, 0.3615, 0.0065], [0.294, 0.3615, 0.014]] as Point[]).map((p) => { p[2] *= s; return new Vector3(...onto(p, 0.0012)) })
    add(shape(new TubeGeometry(new CatmullRomCurve3(lip), 9, 0.0011, 5)), 'plain', () => [0.2, 0.13, 0.13], HEAD)
  }
  add(shape(new SphereGeometry(1, 12, 9).scale(0.0052, 0.0042, 0.0068).translate(...onto([0.308, 0.3795, 0], 0.0002))), 'metal', () => [0.72, 0.46, 0.44], HEAD)

  const bytes = (from: number[]) => new Uint8Array(from.map((v) => Math.round(clamp(v) * 255)))
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('normal', new BufferAttribute(new Int8Array(face.map((v) => Math.round(v * 127))), 4, true))
  g.setAttribute('tint', new BufferAttribute(bytes(tint), 4, true))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(hairs), 2)) // how long the fur is
  g.setAttribute('bone', new BufferAttribute(new Uint8Array(bone), 4))
  g.setAttribute('hold', new BufferAttribute(bytes(hold), 4, true))
  g.setIndex(new BufferAttribute(new Uint16Array(index), 1))
  g.boundingSphere = new Sphere(new Vector3(0, 0.25, 0), 0.75)
  return g
}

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
export function cat(coat: Coat, lamps: [at: Point, color: string, power: number][], start: Pose, carved = false) {
  grown ??= grow()
  const bones = new Float32Array(BONES * 16)
  const pose = (p: Pose) => bend(p, bones)
  pose(start)
  const g = new InstancedBufferGeometry().copy(grown)
  g.instanceCount = carved ? 1 : 9
  return { mesh: new Mesh(g, soft({ lamps, cat: { bones, coat, layers: g.instanceCount } })), pose }
}
