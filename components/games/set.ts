/**
 * What runs on the three screens of the gaming room, as real little places: a sandy town, a white square by the sea and
 * a football ground. Drawn from scratch, nothing in here is taken from the games. What moves in them is in shooter.ts and football.ts.
 */
import { CircleGeometry, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { Kit, type Pieces, type Placed, type Point } from '../scene/kit.ts'
import { arch, crown, palm, rod, tube, wall, type Span } from '../scene/parts.ts'
import { pipe } from '../scene/skin.ts'

/** Where the sun of all three stands: so far away that its light comes from one side everywhere. */
export const SUN: Point = [-0.48, 0.62, 0.62]
const FAR = 20000

/** A sky seen from inside, from one colour at its foot to another overhead. */
function dome(k: Kit, low: string, high: string, r = 150) {
  const first = k.count
  k.put(new SphereGeometry(r, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), low, { of: 'glow', ghost: true })
  const [a, b] = [low, high].map((ink) => new Color(ink))
  for (let i = first; i < k.count; i++) {
    const c = a.clone().lerp(b, Math.min(1, Math.max(0, k.at[i * 3 + 1] / r)) ** 0.6).convertLinearToSRGB()
    k.tint.splice(i * 4, 3, c.r, c.g, c.b)
  }
}
/** A box from here to there. */
const block = (k: Kit, x: Span, y: Span, z: Span, ink: string, of: Placed & Parameters<Kit['box']>[3] = {}) => k.box([(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], [x[1] - x[0], y[1] - y[0], z[1] - z[0]], ink, of)

// ---- a sandy town in the sun

const [SAND, PALE, SHADE, WOOD, PLANK] = ['#d2b078', '#e2c896', '#a88455', '#a8743f', '#7a5230']

/** A wooden crate: a frame of beams, and a brace across two of its sides. */
function crate(k: Kit, [x, y, z]: Point, s: number, turn = 0, ink = WOOD) {
  k.inside({ at: [x, y + s / 2, z], turn: [0, turn, 0] }, () => {
    k.box([0, 0, 0], [s * 0.95, s * 0.95, s * 0.95], ink, { of: 'wood', cell: s / 4 })
    const [b, e] = [s * 0.11, s / 2 - s * 0.05]
    const beam = (at: Point, size: Point, faces: string) => k.box(at, size, PLANK, { of: 'wood', cell: s / 2, faces })
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      beam([a * e, 0, c * e], [b, s, b], 'flrt')
      beam([0, a * e, c * e], [s - b * 2, b, b], 'ft')
      beam([c * e, a * e, 0], [b, b, s - b * 2], 'lrt')
    }
    k.box([0, 0, s * 0.485], [b, s * 1.2, 0.03], PLANK, { of: 'wood', cell: s / 2, faces: 'flr', turn: [0, 0, 0.78] })
    k.box([-s * 0.485, 0, 0], [0.03, s * 1.2, b], PLANK, { of: 'wood', cell: s / 2, faces: 'lfk', turn: [0.78, 0, 0] })
    k.box([s * 0.485, 0, 0], [0.03, s * 1.2, b], PLANK, { of: 'wood', cell: s / 2, faces: 'rfk', turn: [-0.78, 0, 0] })
  })
}
/** Teeth along the top of a wall. */
const teeth = (k: Kit, x: Span, y: number, z: number, ink: string, step = 1.15) => { for (let at = x[0] + step / 2; at < x[1]; at += step) k.box([at, y + 0.24, z], [step * 0.58, 0.48, 0.42], ink, { of: 'plaster', cell: 0.6 }) }
/** A deep window with a wooden lattice. */
function lattice(k: Kit, x: number, y: number, z: number, w: number, h: number, ink = '#3f6f86') {
  k.box([x, y, z - 0.2], [w, h, 0.02], '#2a2119', { faces: 'f', cell: 9 })
  for (let i = 0; i <= 4; i++) k.box([x - w / 2 + (w * i) / 4, y, z - 0.08], [0.05, h, 0.05], ink, { of: 'wood', cell: 9, faces: 'flr' })
  for (let i = 0; i <= 4; i++) k.box([x, y - h / 2 + (h * i) / 4, z - 0.08], [w, 0.05, 0.05], ink, { of: 'wood', cell: 9, faces: 'ft' })
  k.box([x, y - h / 2 - 0.08, z + 0.06], [w + 0.3, 0.14, 0.2], PALE, { of: 'plaster', cell: 0.6, faces: 'flrt' })
}

function town(k: Kit) {
  dome(k, '#a9bcc2', '#2f6ea6')
  block(k, [-9, 9], [-0.2, 0], [-19, 3], '#cbb07f', { of: 'paving', faces: 't', cell: 0.5 })
  for (const [x, z] of [[[-30, -9], [-40, 3]], [[9, 30], [-40, 3]], [[-9, 9], [-40, -19]]] as [Span, Span][]) block(k, x, [-0.2, 0], z, '#c4a672', { of: 'paving', faces: 't', cell: 2 })

  // left: a long house with a blue door, lattices, an awning, and beams that stick out under its roof
  k.inside({ at: [-5.2, 0, -7], turn: [0, Math.PI / 2, 0] }, () => {
    const [door, high, low]: [number, number, number, number][] = [[-2.3, -0.7, 0, 2.7], [-7, -5.9, 3.6, 5.1], [3.2, 4.6, 1, 2.6]]
    wall(k, [-11, 9], [0, 6.4], 0, SAND, { holes: [door, high, low, [0.9, 2, 3.6, 5.1]], deep: 0.45, cell: 0.62 })
    k.box([-1.5, 1.35, -0.32], [1.6, 2.7, 0.06], '#3f7f9c', { of: 'wood', faces: 'f', cell: 0.5 })
    for (let i = 0; i < 6; i++) k.box([-2.17 + i * 0.27, 1.35, -0.28], [0.03, 2.7, 0.03], '#2d5f77', { cell: 9, faces: 'f' })
    k.box([-1.5, 2.82, 0.03], [2.1, 0.24, 0.16], PALE, { of: 'plaster', cell: 0.5 })
    lattice(k, -6.45, 4.35, 0, 1.1, 1.5)
    lattice(k, 1.45, 4.35, 0, 1.1, 1.5)
    lattice(k, 3.9, 1.8, 0, 1.4, 1.6, '#8a5a34')
    k.box([0, 0.35, 0.05], [20, 0.7, 0.1], SHADE, { of: 'plaster', faces: 'ft', cell: 0.7 })
    k.box([-1, 6.5, 0.05], [20, 0.2, 0.5], PALE, { of: 'plaster', faces: 'fbt', cell: 0.7 })
    teeth(k, [-11, 9], 6.6, -0.05, SAND)
    for (let x = -10; x < 9; x += 1.4) k.put(tube(0.09, 0.7, 7), PLANK, { at: [x, 5.85, 0.3], turn: [Math.PI / 2, 0, 0], of: 'wood' })
    for (let i = 0; i < 7; i++) k.box([2.7 + i * 0.4, 3.02, 0.75], [0.4, 0.03, 1.55], i % 2 ? '#e8dcc0' : '#b5482f', { of: 'cloth', faces: 'tbf', turn: [0.32, 0, 0], cell: 0.6 })
    for (const x of [2.5, 5.3]) rod(k, [x, 0, 1.45], [x, 2.8, 1.45], 0.035, PLANK, { of: 'wood', ghost: false })
  })

  // across: a thick wall with a gate, one wing of it open
  k.inside({ at: [0, 0, -19] }, () => {
    wall(k, [-9, 9], [0, 5.4], 0, '#cba468', { holes: [[-2.6, 1.2, 0, 4.3]], deep: 1.1, cell: 0.62 })
    arch(k, -0.7, 2.4, 1.9, 4.32, 0.01, '#cba468', PALE, { deep: 1.1, stones: 15, ring: 0.3 })
    k.box([0, 5.5, 0.04], [18, 0.2, 0.4], PALE, { of: 'plaster', faces: 'ftb', cell: 0.8 })
    teeth(k, [-9, 9], 5.6, -0.1, '#cba468')
    for (const [x, turn] of [[-2.55, -0.35], [1.15, 1.15]]) k.inside({ at: [x, 0, -0.55], turn: [0, turn, 0] }, () => {
      const s = -Math.sign(x)
      for (let i = 0; i < 5; i++) k.box([s * (0.18 + i * 0.36), 1.95, 0], [0.34, 3.9, 0.08], i % 2 ? '#8a5e36' : '#7d5430', { of: 'wood', cell: 0.8, faces: 'flrk' })
      for (const y of [0.7, 2.0, 3.3]) k.box([s * 0.9, y, 0.06], [1.8, 0.2, 0.06], '#4b3a2c', { of: 'metal', cell: 0.9, faces: 'ftb' })
    })
  })
  // what stands beyond it: a bright wall, houses, a tower with a dome, palms
  block(k, [-14, 14], [0, 3.4], [-31, -30], PALE, { of: 'plaster', faces: 'ft', cell: 1.4 })
  for (const [x, w, h, z] of [[-13, 9, 8.5, -34], [-4.5, 6, 6.5, -38], [13, 9, 7.6, -35], [5, 5, 9, -44]]) { k.box([x, h / 2, z], [w, h, 6], SAND, { of: 'plaster', cell: 1.6 }); for (let i = 0; i < 3; i++) k.box([x - w / 3 + (i * w) / 3, h * 0.7, z + 3.02], [0.7, 1.2, 0.02], '#4a3826', { faces: 'f', cell: 9 }) }
  k.inside({ at: [7.6, 0, -27] }, () => {
    k.box([0, 6, 0], [3, 12, 3], '#dcc090', { of: 'plaster', cell: 0.9, faces: 'flr' })
    for (const [y, w] of [[7.6, 3.3], [12.05, 3.7]]) k.box([0, y, 0], [w, 0.3, w], PALE, { of: 'plaster', cell: 0.9 })
    for (const s of [-0.7, 0.7]) k.box([s, 9.8, 1.52], [0.7, 2.2, 0.05], '#4a3826', { faces: 'f', cell: 9 })
    k.put(tube(1.35, 1.1, 14), '#dcc090', { at: [0, 12.7, 0], of: 'plaster' })
    k.put(new SphereGeometry(1.5, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), '#4c8f97', { at: [0, 13.2, 0], scale: [1, 1.05, 1] })
    rod(k, [0, 14.6, 0], [0, 15.9, 0], 0.05, '#c9963f')
  })
  palm(k, [-6.8, 0, -24], 8.5, 4, 2)
  palm(k, [3.3, 0, -25.5], 9.5, 8, 2)
  palm(k, [11.5, 1.3, -17], 7.5, 12, 2)

  // right: a raised place with crates on it, steps up to it, and a wall behind
  block(k, [4.6, 14], [0, 1.25], [-18, -5.6], '#c49c62', { of: 'plaster', faces: 'fl', cell: 0.5 })
  block(k, [4.6, 14], [1.15, 1.25], [-18, -5.6], '#cbb07f', { of: 'paving', faces: 't', cell: 0.6 })
  k.box([4.62, 1.3, -11.8], [0.34, 0.16, 12.4], PALE, { of: 'plaster', cell: 0.7, faces: 'flt' })
  for (let i = 0; i < 4; i++) block(k, [4.6, 7], [0, 1 - i * 0.25], [-5.6 + i * 0.38, -5.22 + i * 0.38], '#c9ab78', { of: 'plaster', faces: 'flt', cell: 0.6 })
  k.inside({ at: [12.6, 0, -8], turn: [0, -Math.PI / 2, 0] }, () => { wall(k, [-9, 9], [0, 7], 0, SAND, { holes: [[-3, -1.8, 3.6, 5.2]], cell: 0.9 }); lattice(k, -2.4, 4.4, 0, 1.2, 1.6); teeth(k, [-9, 9], 7, -0.1, SAND) })
  crate(k, [7.2, 1.25, -9.4], 1.6, 0.12)
  crate(k, [9.0, 1.25, -9.9], 1.6, -0.06, '#9c6a3a')
  crate(k, [7.9, 2.85, -9.6], 1.25, 0.42)
  crate(k, [6.2, 1.25, -14.6], 1.5, 0.3)
  // sand bags along the edge
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) k.put(new SphereGeometry(1, 9, 6), row % 2 ? '#b99a68' : '#ae8f5e', { at: [5.35 + (i + row / 2) * 0.62, 1.4 + row * 0.23, -7 + (i % 2) * 0.05], turn: [0, i * 0.4, 0], scale: [0.36, 0.14, 0.2], of: 'cloth' })

  // in the middle: crates to hide behind, two drums, and one crate right beside the visitor
  crate(k, [1.7, 0, -9.6], 1.7, 0.2)
  crate(k, [3.1, 0, -10.6], 1.4, -0.25, '#9c6a3a')
  crate(k, [1.95, 1.7, -9.7], 1.1, 0.62)
  crate(k, [-3.6, 0, -3.9], 1.25, 0.35)
  crate(k, [-4.1, 0, -13.6], 1.5, 0.1, '#9c6a3a')
  for (const [x, z, ink] of [[-1.9, -12.4, '#a4452e'], [-1.15, -12.9, '#3f7f86']] as const) {
    k.put(tube(0.33, 1.02, 16), ink, { at: [x, 0.51, z], of: 'metal' })
    for (const y of [0.02, 0.35, 0.68, 1.01]) k.put(new TorusGeometry(0.335, 0.018, 5, 18), ink, { at: [x, y, z], turn: [Math.PI / 2, 0, 0], of: 'metal' })
  }
  // washing on a line across the street
  rod(k, [-5, 5.2, -14], [12.4, 5.4, -13], 0.015, '#3a3128')
  for (const [i, ink] of ['#c9553a', '#e9dfc8', '#3f7f9c', '#e0b04a', '#e9dfc8'].entries()) k.box([-3.4 + i * 1.5, 4.86, -13.9 + i * 0.08], [0.9, 0.75, 0.02], ink, { of: 'cloth', cell: 0.4, faces: 'fk', turn: [0.1, 0, 0] })
}

// ---- a white square high over the sea

const [LIME, STONE, TEAL, ROOF, STEEL] = ['#ece6da', '#cfc8ba', '#2fa79b', '#c0603c', '#47535f']

/** A crate from tomorrow: steel edges, and something in it that glows. */
function cell(k: Kit, [x, y, z]: Point, [w, h, d]: Point, turn: number, shell: string, glow: string) {
  k.inside({ at: [x, y + h / 2, z], turn: [0, turn, 0] }, () => {
    k.box([0, 0, 0], [w * 0.96, h * 0.96, d * 0.96], shell, { of: 'metal', cell: 0.45 })
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      k.box([(a * w) / 2 - a * 0.06, 0, (c * d) / 2 - c * 0.06], [0.14, h, 0.14], STEEL, { of: 'metal', cell: 0.7, faces: 'flrt' })
      k.box([0, (a * h) / 2 - a * 0.06, (c * d) / 2 - c * 0.06], [w, 0.14, 0.14], STEEL, { of: 'metal', cell: 0.7, faces: 'ft' })
      k.box([(c * w) / 2 - c * 0.06, (a * h) / 2 - a * 0.06, 0], [0.14, 0.14, d], STEEL, { of: 'metal', cell: 0.7, faces: 'lrt' })
    }
    k.box([0, 0, d / 2 - 0.005], [w * 0.5, h * 0.42, 0.03], glow, { of: 'glow', cell: 9, faces: 'f', ghost: true })
    for (const s of [-1, 1]) k.box([s * (w / 2 - 0.005), 0, 0], [0.03, h * 0.42, d * 0.5], glow, { of: 'glow', cell: 9, faces: 'lr', ghost: true })
    k.box([0, 0, d / 2 + 0.012], [0.05, h * 0.42, 0.02], STEEL, { cell: 9, faces: 'f', ghost: true })
  })
}

function square(k: Kit) {
  dome(k, '#a8c6bd', '#2c86a8')
  block(k, [-9, 9], [-0.2, 0], [-20, 3], '#d9d2c4', { of: 'paving', faces: 't', cell: 0.5 })
  for (const [x, z] of [[[-26, -9], [-34, 3]], [[9, 26], [-34, 3]], [[-9, 9], [-34, -20]]] as [Span, Span][]) block(k, x, [-0.2, 0], z, '#d0c9ba', { of: 'paving', faces: 't', cell: 2 })
  // a line of teal in the floor, up to the place that has to be held
  k.put(new TorusGeometry(3.4, 0.09, 4, 48), TEAL, { at: [2.4, 0.0, -11], turn: [Math.PI / 2, 0, 0], ghost: true })
  block(k, [-0.75, -0.6], [0, 0.015], [-20, 3], TEAL, { faces: 't', cell: 0.6, ghost: true })

  // left: an arcade of three arches with a roof of clay tiles
  k.inside({ at: [-5.4, 0, -8], turn: [0, Math.PI / 2, 0] }, () => {
    const arches = [-6, -2, 2]
    wall(k, [-9, 5], [0, 6.2], 0, LIME, { holes: [...arches.map((x): [number, number, number, number] => [x - 1.3, x + 1.3, 0, 3.4]), ...arches.map((x): [number, number, number, number] => [x - 0.5, x + 0.5, 4.3, 5.6])], deep: 0.5, cell: 0.6 })
    for (const x of arches) {
      arch(k, x, 2.1, 1.3, 3.42, 0.01, LIME, STONE, { deep: 0.5, stones: 13, ring: 0.2 })
      k.box([x, 4.95, -0.2], [1, 1.3, 0.04], '#24343c', { faces: 'f', cell: 9 })
      for (const s of [-1, 1]) k.box([x + s * 0.78, 4.95, 0.04], [0.5, 1.36, 0.06], TEAL, { of: 'wood', cell: 0.6, faces: 'flrt' })
      k.box([x, 4.22, 0.1], [1.5, 0.12, 0.26], STONE, { of: 'plaster', cell: 0.6, faces: 'flrt' })
    }
    k.box([-2, 1.7, -3.2], [14, 3.4, 0.1], '#c9d6cf', { of: 'plaster', faces: 'f', cell: 0.9 })
    k.box([-2, 3.45, -1.8], [14, 0.1, 3], '#c9c1b1', { faces: 'b', cell: 1 })
    k.box([-2, 6.55, 0.1], [14.4, 0.14, 2.3], ROOF, { of: 'tiles', turn: [0.42, 0, 0], cell: 0.7, faces: 'tfb' })
    k.box([-2, 0.18, 0.09], [14, 0.36, 0.18], STONE, { of: 'plaster', faces: 'ft', cell: 0.7 })
  })

  // across: a gatehouse with a round arch, red cloth on both sides of it, and the sea of air behind
  k.inside({ at: [0, 0, -20] }, () => {
    wall(k, [-9, 9], [0, 6], 0, LIME, { holes: [[-2.2, 2.2, 0, 4.5]], deep: 1.4, cell: 0.65 })
    arch(k, 0, 2.3, 2.2, 4.52, 0.01, LIME, STONE, { deep: 1.4, stones: 17, ring: 0.3 })
    k.box([0, 6.1, 0.1], [18, 0.24, 0.7], STONE, { of: 'plaster', faces: 'ftb', cell: 0.8 })
    k.box([0, 6.75, -0.6], [18.6, 0.16, 2.6], ROOF, { of: 'tiles', turn: [0.4, 0, 0], cell: 0.9, faces: 'tf' })
    for (const s of [-1, 1]) {
      k.box([s * 3.9, 3.6, 0.09], [1.15, 3.7, 0.03], '#d6413f', { of: 'cloth', faces: 'f', cell: 0.5 })
      k.box([s * 3.9, 5.5, 0.12], [1.35, 0.08, 0.08], '#3a3f46', { cell: 9 })
      for (const t of [-1, 1]) k.box([s * 3.9 + t * 0.2, 3.9, 0.11], [0.13, 1.2, 0.01], '#f4ead9', { faces: 'f', cell: 9, turn: [0, 0, t * 0.42], ghost: true })
    }
  })
  for (const [x, z, h, w] of [[-14, -38, 9, 8], [15, -40, 11, 8], [6, -52, 14, 9], [-5, -56, 10, 10]]) {
    k.box([x, h / 2, z], [w, h, 7], '#dfe3dc', { of: 'plaster', cell: 2 })
    k.put(new ConeGeometry(w * 0.78, 2.4, 4), ROOF, { at: [x, h + 1.2, z], turn: [0, Math.PI / 4, 0], of: 'tiles' })
  }
  // cypresses in stone tubs
  for (const [i, [x, z, h]] of [[-3.7, -17.6, 4.4], [6.7, -18, 4.8], [8.4, -13.5, 4.2], [-9.5, -24, 9], [10, -25, 10]].entries()) {
    k.put(tube(0.5, 0.6, 12, 0.6), STONE, { at: [x, 0.3, z], of: 'plaster' })
    crown(k, [x, h * 0.56 + 0.4, z], [0.52 + h * 0.03, h * 0.56, 0.52 + h * 0.03], ['#1f4436', '#2f6a4c', '#3b7d58', '#28594a'], 30 + i, 2)
  }

  // right: a raised walk with a rail, and stairs up to it
  block(k, [6, 14], [0, 2.1], [-19, -7.5], LIME, { of: 'plaster', faces: 'fl', cell: 0.6 })
  block(k, [6, 14], [2, 2.1], [-19, -7.5], '#d9d2c4', { of: 'paving', faces: 't', cell: 0.8 })
  k.box([6.02, 2.16, -13.2], [0.4, 0.2, 11.6], STONE, { of: 'plaster', faces: 'flt', cell: 0.8 })
  for (let i = 0; i < 6; i++) block(k, [6, 9], [0, 1.8 - i * 0.3], [-7.5 + i * 0.34, -7.16 + i * 0.34], '#ddd6c8', { of: 'plaster', faces: 'flt', cell: 0.7 })
  for (let z = -18.5; z < -7; z += 1.2) rod(k, [6.1, 2.2, z], [6.1, 3.1, z], 0.03, '#3a3f46', { ghost: false })
  rod(k, [6.1, 3.1, -18.6], [6.1, 3.1, -7.6], 0.045, '#3a3f46', { ghost: false })
  k.inside({ at: [13.5, 0, -8], turn: [0, -Math.PI / 2, 0] }, () => wall(k, [-9, 9], [0, 7.4], 0, LIME, { cell: 1 }))

  // the place to be held: crates that glow, white and orange cover
  cell(k, [2.3, 0, -10.6], [1.9, 1.7, 1.9], 0.22, '#5d6b78', '#5ff0de')
  cell(k, [4.2, 0, -11.6], [1.5, 1.3, 1.5], -0.2, '#5d6b78', '#5ff0de')
  cell(k, [2.7, 1.7, -10.8], [1.2, 1.0, 1.2], 0.5, '#e6e4de', '#ffb24d')
  cell(k, [-3.3, 0, -4.2], [1.3, 1.2, 1.3], 0.3, '#e6e4de', '#ffb24d')
  for (const [x, z, turn] of [[-2.2, -13.4, 0.1], [0.4, -15.2, -0.15]]) k.inside({ at: [x, 0, z], turn: [0, turn, 0] }, () => {
    k.box([0, 0.62, 0], [1.9, 1.24, 0.36], '#e8e4da', { of: 'metal', cell: 0.45 })
    k.box([0, 0.98, 0.19], [1.9, 0.14, 0.02], '#f0843a', { faces: 'f', cell: 0.6 })
    k.box([0, 0.1, 0.05], [2.1, 0.2, 0.62], STEEL, { of: 'metal', cell: 0.6 })
  })
  // a cloud somebody threw, and a wall of ice
  k.put(new SphereGeometry(2.1, 30, 20), '#4a4a86', { at: [-1.9, 1.5, -17.2] })
  for (let i = 0; i < 4; i++) k.inside({ at: [7.4 + i * 1.12, 2.1, -11 - (i % 2) * 0.12], turn: [0, 0.12 - i * 0.05, 0] }, () => {
    k.box([0, 1.15, 0], [1.06, 2.3, 0.6], '#62c6dd', { cell: 0.6 })
    for (const [x, h] of [[-0.3, 0.55], [0.05, 0.8], [0.34, 0.42]]) k.put(new ConeGeometry(0.24, h, 5), '#9be4f2', { at: [x, 2.3 + h / 2, 0], scale: [1, 1, 1.1] })
    for (const s of [-0.28, 0.22]) k.box([s, 1.2, 0.305], [0.05, 1.7, 0.01], '#c9f6ff', { of: 'glow', faces: 'f', cell: 9, turn: [0, 0, s], ghost: true })
  })
}

// ---- a football ground on a sunny afternoon. x runs from goal to goal

/** Half the length and half the width of the grass between the lines. */
export const PITCH: [number, number] = [50, 32]
/** The slopes the crowd sits on: the middle, how long, how far up the slope, which way it is turned and how steep it is. */
export const STANDS: { at: Point; size: [number, number]; turn: number; steep: number }[] = [
  { at: [0, 5.2, -43], size: [112, 14.4], turn: 0, steep: 0.6 },
  { at: [0, 15.6, -58], size: [124, 13.6], turn: 0, steep: 0.72 },
  { at: [-66, 5.2, 0], size: [74, 14.4], turn: Math.PI / 2, steep: 0.6 },
  { at: [66, 5.2, 0], size: [74, 14.4], turn: -Math.PI / 2, steep: 0.6 },
  { at: [-81, 15.6, 0], size: [80, 13.6], turn: Math.PI / 2, steep: 0.72 },
  { at: [81, 15.6, 0], size: [80, 13.6], turn: -Math.PI / 2, steep: 0.72 },
]

/** A goal of white pipe with its net. The mouth looks along +z. */
export function goal(k: Kit) {
  const [w, h, d] = [3.66, 2.44, 2]
  const white = '#f2f2ee'
  for (const s of [-1, 1]) {
    k.put(tube(0.06, h, 10), white, { at: [s * (w + 0.06), h / 2, 0] })
    pipe(k, [[s * (w + 0.06), h, 0], [s * (w + 0.06), h, -0.9], [s * (w + 0.06), 0.05, -d]], 0.03, '#d9dbd8', { round: 5, steps: 3 })
  }
  k.put(tube(0.06, 2 * w + 0.24, 10), white, { at: [0, h + 0.06, 0], turn: [0, 0, Math.PI / 2] })
  const net = '#c9d2cf'
  const thin = (a: Point, b: Point) => rod(k, a, b, 0.012, net, { round: 3 })
  for (let i = 0; i <= 18; i++) { const x = -w + (2 * w * i) / 18; thin([x, h, 0], [x, h, -0.9]); thin([x, h, -0.9], [x, 0, -d]) }
  for (let j = 0; j <= 6; j++) { const t = j / 6; const [y, z] = [h * (1 - t), -0.9 - (d - 0.9) * t]; thin([-w, y, z], [w, y, z]); for (const s of [-1, 1]) thin([s * w, y, 0], [s * w, y, z]) }
  for (const s of [-1, 1]) for (let i = 1; i < 5; i++) thin([s * w, h, -i * 0.22], [s * w, 0, -i * 0.42])
}

function ground(k: Kit) {
  dome(k, '#a6c2d2', '#2f78b8', 240)
  const [L, W] = PITCH
  k.box([0, -0.25, 0], [200, 0.2, 150], '#6b7a72', { faces: 't', cell: 8 })
  // mown in stripes, one light, one dark
  for (let i = 0; i < 20; i++) k.box([-L - 5 + (i + 0.5) * 5.5, -0.1, 0], [5.5, 0.2, W * 2 + 9], i % 2 ? '#4f9a3c' : '#418a33', { faces: 't', cell: 2.2, of: 'cloth' })
  const line = (x: number, z: number, w: number, d: number) => k.box([x, 0.004, z], [w, 0.008, d], '#eef2ea', { faces: 't', cell: 6, ghost: true })
  for (const s of [-1, 1]) {
    line(0, s * W, L * 2, 0.14); line(s * L, 0, 0.14, W * 2)
    line(s * (L - 16.5), 0, 0.14, 40.3); line(s * (L - 5.5), 0, 0.14, 18.3)
    for (const t of [-1, 1]) { line(s * (L - 8.25), t * 20.15, 16.5, 0.14); line(s * (L - 2.75), t * 9.15, 5.5, 0.14) }
    k.put(new CylinderGeometry(0.16, 0.16, 0.01, 12), '#eef2ea', { at: [s * (L - 11), 0.004, 0], ghost: true })
    k.put(new TorusGeometry(9.15, 0.07, 3, 20, 1.86), '#eef2ea', { at: [s * (L - 11), 0, 0], turn: [Math.PI / 2, 0, s > 0 ? Math.PI - 0.93 : -0.93], ghost: true })
    k.inside({ at: [s * L, 0, 0], turn: [0, (-s * Math.PI) / 2, 0] }, () => goal(k))
    for (const t of [-1, 1]) { rod(k, [s * L, 0, t * W], [s * L, 1.6, t * W], 0.03, '#f4d23a'); k.box([s * L - s * 0.2, 1.42, t * W], [0.4, 0.3, 0.02], '#d8322e', { cell: 9, faces: 'fk', ghost: true }) }
  }
  line(0, 0, 0.14, W * 2)
  k.put(new TorusGeometry(9.15, 0.07, 3, 56), '#eef2ea', { turn: [Math.PI / 2, 0, 0], ghost: true })
  k.put(new CylinderGeometry(0.16, 0.16, 0.01, 12), '#eef2ea', { at: [0, 0.004, 0], ghost: true })

  // the stands: steps under the crowd, a gallery between the two rings, roofs that throw their shade on the grass
  for (const { at: [x, y, z], size: [w, h], turn, steep } of STANDS) k.inside({ at: [x, y, z], turn: [0, turn, 0] }, () => {
    const [rise, deep] = [Math.sin(steep) * h, Math.cos(steep) * h]
    k.box([0, -0.12, 0], [w, 0.2, h], '#7e848c', { turn: [steep, 0, 0], faces: 't', cell: 5 })
    k.box([0, -rise / 2 - 0.6, deep / 2], [w, 1.5, 0.3], '#c9ced4', { faces: 'ft', cell: 6 })
    k.box([0, rise / 2 + 1.2, -deep / 2 - 0.4], [w, 2.6, 0.4], '#4a515b', { faces: 'f', cell: 6 })
  })
  k.box([0, 25.4, -56], [132, 0.5, 26], '#dfe4e8', { cell: 6, turn: [0.06, 0, 0] })
  for (const s of [-1, 1]) k.box([s * 78, 25.4, 0], [26, 0.5, 90], '#dfe4e8', { cell: 6, turn: [0, 0, s * 0.06] })
  for (let i = -6; i <= 6; i++) rod(k, [i * 10, 0, -66], [i * 10, 25, -66], 0.3, '#aeb6bd', { ghost: false })
  // a tunnel, two benches
  for (const s of [-1, 1]) k.box([s * 9, 0.9, -W - 4.6], [7, 1.7, 1.6], '#30363f', { of: 'glass', cell: 1.5 })
}

/** How far apart the three stand, so that none of them throws a shadow on another. */
const APART = 1500
export default function games(): Pieces {
  const pieces = Object.fromEntries(Object.entries({ town, square, ground }).map(([name, build], i) => { const k = new Kit({ at: [i * APART, 0, 0] }); build(k); return [name, k] }))
  pieces.town.lamp({ at: SUN.map((v) => v * FAR) as Point, color: '#ffefd2', power: Math.PI * FAR ** 2 * 1.02, r: FAR * 0.006 })
  return pieces
}

// ---- what the player holds, and who is hit. No light is worked out for these: they move

/** A hand in a glove, its fingers closed round something along z. The arm comes from behind. */
function hand(k: Kit, glove: string, sleeve: string, arm: Point) {
  k.put(new SphereGeometry(1, 14, 10), glove, { at: [0, 0, 0], scale: [0.036, 0.03, 0.05], of: 'cloth' })
  for (let i = 0; i < 4; i++) pipe(k, [[0.024, -0.006, -0.036 + i * 0.022], [0.044, 0.016, -0.038 + i * 0.022], [0.04, 0.044, -0.038 + i * 0.022], [0.014, 0.054, -0.036 + i * 0.022]], 0.0115, glove, { of: 'cloth', round: 7, steps: 3 })
  pipe(k, [[-0.026, 0.004, 0.012], [-0.042, 0.03, -0.004], [-0.034, 0.052, -0.026]], 0.0125, glove, { of: 'cloth', round: 7, steps: 3 })
  pipe(k, [[0, -0.004, 0.03], arm.map((v) => v * 0.45) as Point, arm], (t) => 0.034 + t * 0.03, sleeve, { of: 'cloth', round: 12, steps: 4 })
  pipe(k, [arm.map((v) => v * 0.2 + 0.0) as Point, arm.map((v) => v * 0.3) as Point], 0.045, glove, { of: 'cloth', round: 12, steps: 2 })
}

/** The rifle with the wooden handguard and the bent magazine. The muzzle looks along -z. */
function rifle(k: Kit) {
  const [iron, dark, wood] = ['#4a4d54', '#2b2d33', '#8f4f26']
  k.box([0, 0, 0], [0.036, 0.062, 0.27], iron, { of: 'metal', cell: 0.09 })
  k.put(tube(0.0185, 0.26, 14), iron, { at: [0, 0.03, 0], turn: [Math.PI / 2, 0, 0], of: 'metal' }) // the round cover on top
  for (let i = 0; i < 5; i++) k.put(new TorusGeometry(0.0188, 0.0014, 4, 14, Math.PI), dark, { at: [0, 0.03, -0.05 + i * 0.035], of: 'metal' })
  k.box([0.019, 0.012, 0.015], [0.004, 0.016, 0.085], dark, { cell: 9 })
  rod(k, [0.018, 0.018, 0.045], [0.044, 0.02, 0.043], 0.006, iron, { round: 8 })
  k.put(tube(0.0085, 0.42, 10), iron, { at: [0, 0.005, -0.44], turn: [Math.PI / 2, 0, 0], of: 'metal' })
  k.put(tube(0.0105, 0.22, 10), iron, { at: [0, 0.034, -0.3], turn: [Math.PI / 2, 0, 0], of: 'metal' })
  k.put(new SphereGeometry(1, 16, 12), wood, { at: [0, 0.002, -0.235], scale: [0.029, 0.031, 0.115], of: 'wood' })
  k.put(new SphereGeometry(1, 14, 10), wood, { at: [0, 0.036, -0.255], scale: [0.02, 0.018, 0.085], of: 'wood' })
  k.box([0, 0.014, -0.35], [0.026, 0.05, 0.026], iron, { of: 'metal', cell: 9 })
  k.box([0, 0.055, -0.115], [0.018, 0.018, 0.05], dark, { cell: 9 })
  for (const s of [-1, 1]) k.box([s * 0.0065, 0.068, -0.095], [0.005, 0.012, 0.008], dark, { cell: 9 })
  k.box([0, 0.02, -0.575], [0.014, 0.05, 0.02], iron, { of: 'metal', cell: 9 })
  k.put(new TorusGeometry(0.0125, 0.0028, 5, 16), dark, { at: [0, 0.054, -0.575] })
  rod(k, [0, 0.04, -0.575], [0, 0.058, -0.575], 0.0022, dark)
  k.put(tube(0.0125, 0.05, 10), dark, { at: [0, 0.005, -0.655], turn: [Math.PI / 2, 0, 0], of: 'metal' })
  pipe(k, [[0, -0.02, -0.075], [0, -0.09, -0.085], [0, -0.16, -0.115], [0, -0.215, -0.16]], 0.0115, dark, { round: 8, steps: 4, wide: { way: [0, 0, 1], by: 2.7 } })
  pipe(k, [[0, -0.02, 0.075], [0, -0.07, 0.088], [0, -0.115, 0.108]], 0.0135, wood, { of: 'wood', round: 8, steps: 3, wide: { way: [0, 0, 1], by: 1.6 } })
  k.put(new TorusGeometry(0.024, 0.003, 5, 14, Math.PI), dark, { at: [0, -0.031, 0.03], turn: [Math.PI, Math.PI / 2, 0] })
  pipe(k, [[0, 0.012, 0.13], [0, -0.008, 0.22], [0, -0.03, 0.34]], 0.016, wood, { of: 'wood', round: 10, steps: 3, wide: { way: [0, 1, 0], by: 1.9 } })
  k.inside({ at: [0.0, -0.036, -0.225], turn: [0, 0.1, 0] }, () => hand(k, '#33343a', '#6d6a4c', [-0.13, -0.16, 0.36]))
  k.inside({ at: [0.004, -0.085, 0.1], turn: [-0.5, 0, 0], scale: [-1, 1, 1] }, () => hand(k, '#33343a', '#6d6a4c', [-0.08, -0.06, 0.4]))
}

/** The white one from tomorrow, with a red line of light. */
function carbine(k: Kit) {
  const [shell, dark, steel] = ['#d9dce0', '#2c313a', '#7d8792']
  k.box([0, 0.004, 0], [0.044, 0.07, 0.25], shell, { of: 'lacquer', cell: 0.06 })
  k.box([0, 0.052, -0.09], [0.022, 0.026, 0.42], dark, { of: 'metal', cell: 0.1 })
  for (let i = 0; i < 12; i++) k.box([0, 0.068, 0.09 - i * 0.031], [0.026, 0.009, 0.016], dark, { cell: 9, faces: 'flrtk' })
  k.box([0, 0.006, -0.255], [0.05, 0.064, 0.25], shell, { of: 'lacquer', cell: 0.06 })
  k.box([0, -0.012, -0.38], [0.04, 0.03, 0.11], dark, { of: 'metal', cell: 0.06 })
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) k.box([s * 0.0255, 0.01, -0.17 - i * 0.048], [0.003, 0.028, 0.026], dark, { cell: 9, turn: [0.35, 0, 0] })
    k.box([s * 0.0228, 0.012, 0.02], [0.003, 0.007, 0.15], '#ff4b55', { of: 'glow', cell: 9 })
    k.box([s * 0.024, -0.02, 0.05], [0.004, 0.02, 0.09], steel, { of: 'metal', cell: 9 })
  }
  k.put(tube(0.0105, 0.2, 12), steel, { at: [0, 0.012, -0.47], turn: [Math.PI / 2, 0, 0], of: 'metal' })
  k.put(tube(0.019, 0.09, 8), dark, { at: [0, 0.012, -0.58], turn: [Math.PI / 2, Math.PI / 8, 0], of: 'metal' })
  k.box([0, 0.085, 0.02], [0.034, 0.03, 0.06], dark, { cell: 9 })
  k.put(new TorusGeometry(0.0165, 0.004, 6, 18), dark, { at: [0, 0.106, 0.0] })
  k.put(new SphereGeometry(0.003, 8, 6), '#5ff0de', { at: [0, 0.106, 0.0], of: 'glow' })
  k.box([0, -0.105, -0.075], [0.026, 0.15, 0.066], dark, { of: 'metal', cell: 0.05, turn: [0.12, 0, 0] })
  k.box([0, -0.075, -0.078], [0.029, 0.012, 0.07], '#ff4b55', { cell: 9, turn: [0.12, 0, 0] })
  pipe(k, [[0, -0.03, 0.075], [0, -0.08, 0.09], [0, -0.13, 0.106]], 0.0135, dark, { of: 'cloth', round: 8, steps: 3, wide: { way: [0, 0, 1], by: 1.5 } })
  pipe(k, [[0, 0.014, 0.12], [0, 0.004, 0.22], [0, -0.012, 0.34]], 0.017, shell, { of: 'lacquer', round: 10, steps: 3, wide: { way: [0, 1, 0], by: 2 } })
  k.inside({ at: [0.0, -0.05, -0.25], turn: [0, 0.1, 0] }, () => hand(k, '#e9e4d8', '#26424e', [-0.13, -0.16, 0.36]))
  k.inside({ at: [0.004, -0.09, 0.098], turn: [-0.5, 0, 0], scale: [-1, 1, 1] }, () => hand(k, '#e9e4d8', '#26424e', [-0.08, -0.06, 0.4]))
}

/** A training robot: a white shell, dark joints and one red eye. Its feet are at 0. */
function robot(k: Kit) {
  const [shell, joint, red] = ['#eceef0', '#3a4150', '#ff4b55']
  const ball = new SphereGeometry(1, 16, 12)
  const part = (at: Point, scale: Point, ink = shell, of: 'lacquer' | 'plain' | 'glow' = 'lacquer') => k.put(ball, ink, { at, scale, of })
  part([0, 1.68, 0.0], [0.115, 0.145, 0.125])
  part([0, 1.69, 0.075], [0.085, 0.05, 0.062], '#161b24')
  part([0, 1.69, 0.128], [0.05, 0.016, 0.014], red, 'glow')
  rod(k, [0, 1.46, 0], [0, 1.58, 0], 0.045, joint, { round: 10 })
  part([0, 1.29, 0], [0.225, 0.2, 0.135])
  part([0, 1.31, 0.1], [0.09, 0.07, 0.05], '#161b24')
  part([0, 1.31, 0.142], [0.036, 0.036, 0.014], red, 'glow')
  rod(k, [0, 0.96, 0], [0, 1.16, 0], 0.085, joint, { round: 12 })
  part([0, 0.95, 0], [0.165, 0.1, 0.115])
  for (const s of [-1, 1]) {
    part([s * 0.265, 1.4, 0], [0.082, 0.085, 0.085])
    rod(k, [s * 0.285, 1.36, 0], [s * 0.32, 1.1, 0.03], 0.04, joint, { round: 9 })
    part([s * 0.322, 1.07, 0.045], [0.055, 0.075, 0.06])
    rod(k, [s * 0.322, 1.05, 0.05], [s * 0.2, 0.98, 0.27], 0.045, shell, { of: 'lacquer', round: 9, top: 0.032 })
    part([s * 0.185, 0.98, 0.3], [0.038, 0.038, 0.045], joint, 'plain')
    rod(k, [s * 0.095, 0.93, 0], [s * 0.125, 0.52, 0.02], 0.075, shell, { of: 'lacquer', round: 10, top: 0.055 })
    part([s * 0.125, 0.5, 0.02], [0.058, 0.06, 0.062], joint, 'plain')
    rod(k, [s * 0.125, 0.48, 0.02], [s * 0.135, 0.1, -0.01], 0.055, shell, { of: 'lacquer', round: 10, top: 0.045 })
    part([s * 0.138, 0.05, 0.035], [0.055, 0.05, 0.115], joint, 'plain')
  }
}

/**
 * A footballer in nine parts, each in its own place round the joint it hangs on: the body with the head, two upper arms,
 * two lower arms, two thighs, two shins. The kit marks where each begins. Only whoever is seen from close by is `fine`.
 */
type Kitted = { shirt: string; stripe?: string; shorts: string; socks: string }
function player(k: Kit, { shirt, stripe, shorts, socks }: Kitted, skin: string, hair: string, fine: boolean, ten?: string) {
  const [across, down, round] = fine ? [12, 9, 12] : [6, 5, 6]
  const part = (build: () => void) => { k.marks.push(k.count); build() }
  const ball = (at: Point, scale: Point, ink: string) => k.put(new SphereGeometry(1, across, down), ink, { at, scale, of: 'cloth' })
  const limb = (r: number, long: number, ink: string, at: Point, top = r) => k.put(new CylinderGeometry(top, r, long, round, 1, true), ink, { at, of: 'cloth' })
  part(() => {
    k.put(new CylinderGeometry(0.185, 0.15, 0.5, round + 2, 1, true), shirt, { at: [0, 0.27, 0], scale: [1, 1, 0.62], of: 'cloth' })
    ball([0, 0.5, 0], [0.185, 0.075, 0.115], shirt)
    if (stripe) for (const x of fine ? [-0.128, -0.045, 0.045, 0.128] : [-0.09, 0.09]) for (const s of [-1, 1]) k.box([x, 0.27, s * (0.108 - Math.abs(x) * 0.21)], [fine ? 0.036 : 0.06, 0.5, 0.018], stripe, { cell: 9, faces: 'fk' })
    ball([0, 0.02, 0], [0.165, 0.11, 0.115], shorts)
    limb(0.05, 0.12, skin, [0, 0.6, 0])
    ball([0, 0.735, 0.008], [0.082, 0.112, 0.095], skin)
    ball([0, 0.765, -0.012], [0.09, 0.1, 0.098], hair)
    if (ten) for (const [x, y, w, h] of [[0.062, 0.33, 0.022, 0.16], [-0.012, 0.33, 0.02, 0.16], [-0.082, 0.33, 0.02, 0.16], [-0.047, 0.4, 0.05, 0.02], [-0.047, 0.26, 0.05, 0.02]]) k.box([x, y, -0.121], [w, h, 0.012], ten, { cell: 9, faces: 'k' })
  })
  for (const s of [1, -1]) part(() => { ball([0, -0.01, 0], [0.062, 0.065, 0.062], shirt); limb(0.056, 0.17, shirt, [s * 0.012, -0.09, 0], 0.062); limb(0.036, 0.13, skin, [s * 0.012, -0.22, 0], 0.04) })
  for (const s of [1, -1]) part(() => { limb(0.028, 0.24, skin, [s * 0.012, -0.12, 0], 0.036); ball([s * 0.012, -0.27, 0], [0.032, 0.05, 0.036], skin) })
  for (const s of [1, -1]) part(() => { limb(0.1, 0.27, shorts, [s * 0.01, -0.12, 0], 0.092); limb(0.056, 0.2, skin, [0, -0.33, 0], 0.072) })
  for (const s of [1, -1]) part(() => { limb(0.04, 0.36, socks, [0, -0.17, 0], 0.056); if (fine) ball([0, 0, 0.004], [0.054, 0.055, 0.056], skin); ball([s * 0.004, -0.395, 0.055], [0.046, 0.04, 0.125], '#22252c') })
}
/** Who takes the penalties, and who stands between the posts. */
export const [TEN, KEEPER] = [9, 11]
/** Both teams in one piece, the men in the order they are marked: eleven of ours, eleven of theirs, each beginning with the keeper. */
function crew(k: Kit) {
  const skins = ['#8d5a3b', '#c58c62', '#e0b08a', '#6b412a', '#d29b70']
  const hairs = ['#1b1512', '#2c1d14', '#4a2f1c', '#120f0e']
  const teams: Kitted[] = [{ shirt: '#1d3f97', stripe: '#a3203f', shorts: '#1a2d68', socks: '#1d3f97' }, { shirt: '#f2f2f4', shorts: '#e9e9ee', socks: '#f2f2f4' }]
  for (let i = 0; i < 22; i++) {
    const team = +(i > 10)
    const gloves = ['#e6b52c', '#33343c'][team]
    player(k, i % 11 ? teams[team] : { shirt: gloves, shorts: '#22242c', socks: gloves }, skins[((i % 11) * 3 + team) % 5], hairs[((i % 11) + team) % 4], i === TEN || i === KEEPER, i === TEN ? '#ffd34a' : undefined)
  }
}

/** The ball: white, with a dark patch on each corner of a twenty-sided shape. */
function ball(k: Kit) {
  k.put(new SphereGeometry(0.115, 20, 14), '#f4f4f0')
  for (const n of new Set(Array.from({ length: 60 }, (_, i) => [0, 1, 2].map((c) => (new IcosahedronGeometry(1).attributes.position.array[i * 3 + c]).toFixed(3)).join()))) {
    const v = new Vector3(...(n.split(',').map(Number) as Point))
    const t = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), v))
    k.put(new CircleGeometry(0.036, 5), '#1d2230', { at: v.multiplyScalar(0.1145).toArray() as Point, turn: [t.x, t.y, t.z] })
  }
}

export const loose = (): Pieces => Object.fromEntries(Object.entries({ rifle, carbine, robot, ball, crew }).map(([name, build]) => { const k = new Kit(); build(k); return [name, k] }))
