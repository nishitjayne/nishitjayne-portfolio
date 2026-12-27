/**
 * Grows the cat: a skin wrapped round its skeleton, its coat, its ears and eyes. It takes a phone longer than the rest of
 * the street together, so it is done here once (npm run bake cat) and every visitor gets the finished cat.
 */
import { CatmullRomCurve3, Euler, Matrix4, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { BONES, CHEST, EAR, EARS, EYE, EYES, FINE, FRONT, HEAD, HIND, LEGS, LINK, LINKS, NECK, PELVIS, RUMP, TAIL, clamp, leg, mix, step } from '../components/scene/cat.ts'
import { MADE_OF, type Material, type Point } from '../components/scene/kit.ts'

const TAU = Math.PI * 2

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

// a million calls, so plain sums on plain numbers
const SUMS = Float64Array.from(RODS.flatMap(({ a, d, per, r, thin, soft }) => [...a, ...d, per, ...r, thin, soft]))
const ROW = SUMS.length / RODS.length
/** The way from the middle of a rod to a point, and how far that point is above its surface. */
const off = new Float64Array(3)
function above(rod: number, x: number, y: number, z: number) {
  const n = rod * ROW
  const [dx, dy, dz, r] = [SUMS[n + 3], SUMS[n + 4], SUMS[n + 5], SUMS[n + 7]]
  const px = x - SUMS[n], py = y - SUMS[n + 1], pz = (z - SUMS[n + 2]) * SUMS[n + 9]
  const along = (px * dx + py * dy + pz * dz) * SUMS[n + 6]
  const t = along < 0 ? 0 : along > 1 ? 1 : along
  const ox = px - dx * t, oy = py - dy * t, oz = pz - dz * t
  off[0] = ox; off[1] = oy; off[2] = oz
  return Math.sqrt(ox * ox + oy * oy + oz * oz) - r - (SUMS[n + 8] - r) * t
}
/** How far a point is from the skin, less than nothing inside, and in `out` the way out. The cat is the same on both sides. */
const out = new Float64Array(3)
function skin(x: number, y: number, z: number) {
  const side = z < 0 ? -1 : 1
  let d = 9, ox = out[0], oy = out[1], oz = out[2]
  for (let rod = 0; rod < RODS.length; rod++) {
    const e = above(rod, x, y, z * side)
    const soft = SUMS[rod * ROW + 10]
    const s = 0.5 + (0.5 * (d - e)) / soft
    if (s <= 0) continue
    const share = s > 1 ? 1 : s
    const long = e + SUMS[rod * ROW + 7] || 1
    ox += (off[0] / long - ox) * share
    oy += (off[1] / long - oy) * share
    oz += (off[2] / long - oz) * share
    d = d + (e - d) * share - soft * share * (1 - share)
  }
  oz *= side
  const long = Math.sqrt(ox * ox + oy * oy + oz * oz)
  out[0] = ox / long; out[1] = oy / long; out[2] = oz / long
  return d
}
/** The nearest spot on the skin, or a little above it. */
function onto(p: Point, up = 0) {
  for (let i = 0; i < 3; i++) { const d = skin(p[0], p[1], p[2]) - up; for (let k = 0; k < 3; k++) p[k] -= out[k] * d }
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
  const [cx, cy, cz] = axes
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const me = id(i, j, k)
    // most boxes lie wholly inside or outside: all eight corners on one side
    const inside = far[me] < 0
    if (far[me + 1] < 0 === inside && far[me + nx] < 0 === inside && far[me + nx + 1] < 0 === inside && far[me + next[2]] < 0 === inside && far[me + next[2] + 1] < 0 === inside && far[me + next[2] + nx] < 0 === inside && far[me + next[2] + nx + 1] < 0 === inside) continue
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
    own[me] = at.length / 3
    const [x, y, z] = onto([mix(cx[i], cx[i + 1], p[0] / cuts), mix(cy[j], cy[j + 1], p[1] / cuts), mix(cz[k], cz[k + 1], p[2] / cuts)])
    at.push(x, y, z)
    face.push(out[0], out[1], out[2])
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const me = id(i, j, k)
    const s = far[me]
    for (let a = 0; a < 3; a++) {
      if (s < 0 === far[me + next[a]] < 0) continue
      const [b, e] = [next[(a + 1) % 3], next[(a + 2) % 3]]
      const [w, x, y, z] = [own[me], own[me - b], own[me - b - e], own[me - e]]
      if (s < 0) index.push(w, x, y, w, y, z); else index.push(w, y, x, w, z, y)
    }
  }
  return { at, face, index }
}

type Hold = [bone: number, share: number][]
const shares = new Float64Array(BONES)
/** The four bones that hold on best. */
function strongest() {
  const four: Hold = []
  for (let n = 0; n < 4; n++) {
    let best = -1
    for (let b = 0; b < BONES; b++) if (shares[b] >= 0 && (best < 0 || shares[b] > shares[best])) best = b
    if (best < 0) break
    four.push([best, shares[best]])
    shares[best] = -1
  }
  return four
}
/** Whoever is close holds on, so what lies between two bones is shared by both. Also how long the hairs are there. */
function grip(x: number, y: number, z: number): { hold: Hold; hair: number } {
  shares.fill(-1)
  const give = (bone: number, v: number) => { shares[bone] = Math.max(shares[bone], v, 0) }
  let [hair, all] = [0, 0]
  for (let i = 0; i < RODS.length; i++) {
    const rod = RODS[i]
    const w = Math.exp(-Math.max(0, above(i, x, y, Math.abs(z)) + 0.004) / 0.0085)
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
  return { hold: strongest(), hair: hair / all }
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

/** The whole cat at rest: its skin, what every bit of it is made of, and which bones hold it. */
function grow() {
  const [at, face, tint, bone, hold, hairs, index]: number[][] = [[], [], [], [], [], [], []]
  const add = (s: Shape, of: Material, ink: (x: number, y: number, z: number, i: number) => ArrayLike<number>, held?: number) => {
    const from = at.length / 3
    for (let i = 0; i < s.at.length / 3; i++) {
      const [x, y, z] = [s.at[i * 3], s.at[i * 3 + 1], s.at[i * 3 + 2]]
      const g = held === undefined ? grip(x, y, z) : { hold: [[held, 1]] as Hold, hair: of === 'fur' ? 0.003 : 0 }
      const four = g.hold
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

  const byte = (v: number) => Math.round(clamp(v) * 255)
  const column = (from: number[], each: number, n: number, as: (v: number) => number) => from.filter((_, i) => i % each === n).map(as)
  const fine = (v: number) => Math.round(v * FINE)
  return {
    corners: at.length / 3,
    columns: [
      ...[0, 1, 2].map((n) => column(at, 3, n, fine)), column(hairs, 2, 0, fine), ...[0, 1, 2].map((n) => column(face, 4, n, (v) => Math.round(v * 127))),
      ...[0, 1, 2, 3].map((n) => column(tint, 4, n, byte)), ...[0, 1, 2, 3].map((n) => column(bone, 4, n, (v) => v)), ...[0, 1, 2, 3].map((n) => column(hold, 4, n, byte)), index,
    ],
  }
}

/** The cat as a file: how many corners, then one column after the other. Each value is the step from the one before it, all low bytes before the high ones, which packs small. cat.ts reads it. */
export function baked() {
  const { corners, columns } = grow()
  const parts = [new Uint8Array(new Uint32Array([corners]).buffer), ...columns.map((c) => {
    const out = new Uint8Array(c.length * 2)
    c.forEach((v, i) => { const step = v - (c[i - 1] ?? 0); out[i] = step & 255; out[c.length + i] = (step >> 8) & 255 })
    return out
  })]
  return Uint8Array.from(Buffer.concat(parts))
}
