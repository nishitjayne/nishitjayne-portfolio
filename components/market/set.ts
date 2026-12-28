/** The stall market: an old iron market hall with a glass roof, six stalls in a row, and spices, crates and fruit between them. */
import { CircleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry } from 'three'
import { Kit, random, type Pieces } from '../scene/kit.ts'
import { awning, bulbs, gooseneck, LAMP, plant, rod, tube, WARM } from '../scene/parts.ts'
import { APART, STALLS } from './plan.ts'

const [wood, dark, iron, brass, cream, stone] = ['#8a5f3c', '#4a3322', '#26433f', '#c79a4f', '#f0e0bd', '#8d7a68']

/** What each stall is painted: planks, awning, name board. */
export const paints = [
  { planks: '#b5832c', cloth: '#c78a22', board: '#3a2415', ink: '#ffd678', shade: '#7c4310' },
  { planks: '#3f7d5e', cloth: '#2f7a55', board: '#14342a', ink: '#d9f2c4', shade: '#0b5a3c' },
  { planks: '#6a5cae', cloth: '#6353b0', board: '#241c4a', ink: '#e8dcff', shade: '#4b35a0' },
  { planks: '#b44e35', cloth: '#c24a2e', board: '#3d1510', ink: '#ffd9b0', shade: '#8a2413' },
  { planks: '#a04f7d', cloth: '#a8487c', board: '#3b1730', ink: '#ffd6ea', shade: '#7d2358' },
  { planks: '#2f6a98', cloth: '#2d6f9e', board: '#12293f', ink: '#ffdf9a', shade: '#1b4c78' },
]
/** Where the picture of the project hangs in every stall. */
export const PICTURE = { at: [0.92, 2.44, -1.44] as const, size: [3.44, 2.15] as const }

function stall(k: Kit, { planks, cloth, board }: (typeof paints)[number]) {
  k.box([0, 0.08, -0.45], [6.3, 0.16, 2.9], '#5b4330', { of: 'wood' })
  for (let i = 0; i < 15; i++) k.box([-2.87 + i * 0.41, 2.05, -1.58], [0.4, 3.8, 0.06], planks, { of: 'wood', faces: 'f', cell: 0.3 })
  for (const s of [-1, 1]) {
    k.box([s * 3.02, 2.05, -0.98], [0.08, 3.8, 1.2], planks, { of: 'wood', faces: 'flr', cell: 0.3 })
    k.box([s * 3.02, 2.05, 0.62], [0.13, 3.8, 0.13], dark, { of: 'wood' })
    k.box([s * 3.02, 3.7, -0.4], [0.1, 0.12, 2.2], dark, { of: 'wood' })
  }
  // the counter: panels, a worn top, and a brass foot rail
  k.box([0, 0.62, 0.4], [5.86, 0.94, 0.58], planks, { of: 'wood' })
  for (let i = 0; i < 6; i++) {
    const x = -2.42 + i * 0.97
    for (const [at, size] of [[[x, 1.0, 0.7], [0.88, 0.06, 0.03]], [[x, 0.26, 0.7], [0.88, 0.06, 0.03]], [[x - 0.41, 0.63, 0.7], [0.06, 0.8, 0.03]], [[x + 0.41, 0.63, 0.7], [0.06, 0.8, 0.03]]] as const) k.box([...at], [...size], dark, { of: 'wood', cell: 0.5, faces: 'flrtb' })
  }
  k.box([0, 1.12, 0.42], [6.06, 0.07, 0.8], wood, { of: 'wood' })
  rod(k, [-2.9, 0.3, 0.86], [2.9, 0.3, 0.86], 0.022, brass, { round: 7 })
  // the roof, the awning and the name board above it
  k.box([0, 3.98, -0.45], [6.4, 0.08, 2.4], dark, { of: 'wood', faces: 'tbf', cell: 0.35 })
  awning(k, [-3.2, 3.2], 4.0, 0.68, [cloth, cream], { out: 1.2, drop: 0.46, stripe: 0.4, edge: 0.24 })
  k.box([0, 4.5, 0.5], [4.7, 0.8, 0.1], board, { cell: 0.24, faces: 'flrt' })
  for (const y of [4.09, 4.91]) k.box([0, y, 0.52], [4.86, 0.07, 0.18], brass, { of: 'metal', cell: 0.5 })
  for (const s of [-1, 1]) { k.box([s * 2.39, 4.5, 0.52], [0.07, 0.86, 0.18], brass, { of: 'metal', cell: 0.5 }); k.put(new SphereGeometry(0.1, 12, 8), brass, { at: [s * 2.39, 5.03, 0.52], of: 'metal' }) }
  for (const x of [-1.5, 0, 1.5]) gooseneck(k, x, 5.06, 0.46, 3.4)
  // the frame that holds the picture
  const { at: [x, y, z], size: [w, h] } = PICTURE
  k.box([x, y, z - 0.07], [w + 0.1, h + 0.1, 0.05], '#1d1512', { faces: 'flrtb', cell: 0.4 })
  for (const s of [-1, 1]) {
    k.box([x, y + s * (h / 2 + 0.05), z], [w + 0.24, 0.12, 0.12], brass, { of: 'metal', cell: 0.4 })
    k.box([x + s * (w / 2 + 0.05), y, z], [0.12, h + 0.12, 0.12], brass, { of: 'metal', cell: 0.4 })
  }
  for (const [lx, power] of [[-1.85, 9], [0.92, 12]]) {
    rod(k, [lx, 3.94, 0], [lx, 3.72, 0], 0.01, '#1b1c20')
    k.put(new ConeGeometry(0.24, 0.16, 16, 1, true), iron, { at: [lx, 3.66, 0], of: 'metal' })
    k.put(new SphereGeometry(0.075, 10, 8), '#ffdca6', { at: [lx, 3.56, 0], of: 'glow', ghost: true })
    k.lamp({ at: [lx, 3.42, 0], color: WARM, power, r: 0.08 })
  }
}

const star = (r: number) => { const s = new Shape(); for (let i = 0; i < 10; i++) { const [a, q] = [(i * Math.PI) / 5, i % 2 ? r * 0.45 : r]; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q) } return new ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }) }

/** What stands still in each stall, on the wall left of the picture and on the counter. */
const goods: ((k: Kit) => void)[] = [
  // Knowledge Bounty: a board for the posters, a sheriff's star, and coins to win
  (k) => {
    k.box([-1.94, 2.42, -1.52], [1.72, 2.1, 0.05], '#a5713f', { cell: 0.25 })
    for (const s of [-1, 1]) { k.box([-1.94, 2.42 + s * 1.07, -1.48], [1.84, 0.09, 0.1], dark, { of: 'wood' }); k.box([-1.94 + s * 0.88, 2.42, -1.48], [0.09, 2.2, 0.1], dark, { of: 'wood' }) }
    k.put(star(0.34), brass, { at: [0, 5.36, 0.46], of: 'metal' })
    for (const [x, z, n] of [[-0.35, 0.36, 9], [-0.17, 0.46, 5], [-0.52, 0.5, 6], [-0.3, 0.62, 2], [0.02, 0.36, 3]]) for (let i = 0; i < n; i++) k.put(tube(0.075, 0.019, 14), i % 2 ? '#e0ae3d' : '#c98f2a', { at: [x + (i % 3) * 0.006, 1.166 + i * 0.022, z], of: 'metal', ghost: i > 0 })
    k.put(tube(0.17, 0.03, 18), dark, { at: [-1.35, 1.17, 0.46] })
    k.put(new SphereGeometry(0.14, 18, 8, 0, 6.284, 0, 1.5), brass, { at: [-1.35, 1.185, 0.46], of: 'metal' })
    k.put(new SphereGeometry(0.026, 8, 6), brass, { at: [-1.35, 1.34, 0.46], of: 'metal' })
  },
  // Identity Service: rows of small locked boxes, and one that stands open
  (k) => {
    k.box([-1.94, 2.42, -1.5], [1.86, 2.2, 0.08], '#21483a', { of: 'metal' })
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
      const [x, y] = [-2.66 + c * 0.36, 1.5 + r * 0.365]
      if (r === 3 && c === 1) { k.box([x, y, -1.46], [0.3, 0.3, 0.02], '#ffd591', { of: 'glow', faces: 'f' }); k.lamp({ at: [x, y, -1.3], color: LAMP, power: 0.7, r: 0.1 }); k.inside({ at: [x - 0.15, y, -1.44], turn: [0, -1.9, 0] }, () => k.box([0.15, 0, 0], [0.3, 0.3, 0.03], '#5f8f79', { of: 'metal', cell: 0.3 })); continue }
      k.box([x, y, -1.44], [0.32, 0.325, 0.05], (r + c) % 3 ? '#4f8069' : '#5f8f79', { of: 'metal', cell: 0.35, faces: 'flrt' })
      k.put(tube(0.026, 0.03, 8), brass, { at: [x + 0.08, y, -1.41], turn: [Math.PI / 2, 0, 0], of: 'metal', ghost: true })
    }
    k.put(new TorusGeometry(0.1, 0.014, 6, 18), brass, { at: [0.35, 1.2, 0.5], turn: [1.2, 0, 0.3], of: 'metal', ghost: true })
    for (let i = 0; i < 4; i++) k.box([0.42 + i * 0.035, 1.165, 0.6 + (i % 2) * 0.04], [0.02, 0.014, 0.17], brass, { of: 'metal', cell: 9, turn: [0, i * 0.35 - 0.4, 0], ghost: true })
  },
  // Face Attendance: the frame of the class photo, and the register with its pen
  (k) => {
    k.box([-1.94, 2.42, -1.52], [1.94, 2.2, 0.06], dark, { of: 'wood' })
    k.box([0.2, 1.18, 0.46], [0.62, 0.05, 0.42], '#7c2f35', { of: 'cloth', turn: [0, 0.2, 0], cell: 0.2 })
    k.box([0.2, 1.21, 0.46], [0.57, 0.03, 0.38], '#efe6d2', { turn: [0, 0.2, 0], cell: 0.2 })
    rod(k, [0.42, 1.24, 0.6], [0.68, 1.25, 0.42], 0.012, '#22314f')
    plant(k, [2.55, 1.155, 0.4], 0.9, { seed: 8, bloom: '#e9d3ff' })
  },
  // Event Portal: a rope for five posters, a roll of tickets
  (k) => {
    rod(k, [-2.86, 3.36, -1.46], [-0.98, 3.36, -1.46], 0.012, cream, { of: 'cloth' })
    rod(k, [-2.86, 2.4, -1.46], [-0.98, 2.4, -1.46], 0.012, cream, { of: 'cloth' })
    k.put(tube(0.17, 0.12, 20), '#e9c45a', { at: [-0.2, 1.33, 0.45], turn: [0, 0, Math.PI / 2] })
    k.put(tube(0.05, 0.13, 12), dark, { at: [-0.2, 1.33, 0.45], turn: [0, 0, Math.PI / 2] })
    for (let i = 0; i < 6; i++) k.box([-0.2, 1.162 + Math.max(0, 0.02 - i * 0.004), 0.56 + i * 0.075], [0.115, 0.006, 0.07], i % 2 ? '#e9c45a' : '#f3d98c', { cell: 9, ghost: true })
    rod(k, [-2.28, 3.94, 0.1], [-2.28, 3.3, 0.1], 0.008, '#1b1c20')
  },
  // AI Lead Qualifier: pigeonholes full of letters
  (k) => {
    const rnd = random(5)
    k.box([-1.94, 2.42, -1.54], [1.9, 2.2, 0.04], '#3a1c30', {})
    for (let c = 0; c <= 5; c++) k.box([-2.87 + c * 0.372, 2.42, -1.42], [0.035, 2.2, 0.26], wood, { of: 'wood', cell: 0.4 })
    for (let r = 0; r <= 6; r++) k.box([-1.94, 1.34 + r * 0.36, -1.42], [1.9, 0.035, 0.26], wood, { of: 'wood', cell: 0.4 })
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) for (let n = 0; n < Math.floor(rnd() * 4); n++) k.box([-2.75 + c * 0.372 + n * 0.055, 1.5 + r * 0.36, -1.4], [0.02, 0.24, 0.2], ['#f4ecd9', '#e4eef4', '#f7dfe6'][Math.floor(rnd() * 3)], { cell: 0.3, turn: [0, 0, rnd() * 0.24 - 0.12], ghost: true })
  },
  // Ready!: a rail for the path of levels, and a cup at the top
  (k) => {
    k.box([-1.94, 2.42, -1.53], [1.9, 2.2, 0.05], '#1d3f5e', { cell: 0.25 })
    k.put(tube(0.1, 0.04, 16), dark, { at: [0.35, 1.18, 0.42] })
    k.put(tube(0.02, 0.12, 8), '#e0ae3d', { at: [0.35, 1.26, 0.42], of: 'metal' })
    k.put(new CylinderGeometry(0.13, 0.05, 0.2, 18, 1, true), '#e0ae3d', { at: [0.35, 1.42, 0.42], of: 'metal' })
    for (const s of [-1, 1]) k.put(new TorusGeometry(0.06, 0.014, 6, 14), '#e0ae3d', { at: [0.35 + s * 0.145, 1.44, 0.42], of: 'metal', ghost: true })
    plant(k, [2.6, 1.155, 0.4], 0.9, { seed: 4 })
  },
]

/** An iron arch: two hoops and the bars between them. */
function hoops(k: Kit, r: number, flat: number, bars: number) {
  k.put(new TorusGeometry(r, 0.075, 6, 40, Math.PI), iron, { of: 'metal', scale: [1, flat, 1] })
  k.put(new TorusGeometry(r - 0.4, 0.04, 6, 36, Math.PI), iron, { of: 'metal', scale: [1, flat, 1], ghost: true })
  for (let b = 1; b < bars; b++) {
    const a = (b * Math.PI) / bars
    const [c, s] = [Math.cos(a), Math.sin(a) * flat]
    rod(k, [c * (r - 0.4), s * (r - 0.4), 0], [c * r, s * r, 0], 0.022, iron)
  }
}

/** The hall is eight bays long. Halfway between its long walls the roof is highest, and the lamps hang there. */
const [FROM, TO, MIDDLE, HALF] = [-1.5 * APART, (STALLS + 0.5) * APART, 3, 10.4]

/** One long side: arched windows with the night behind them, shut stalls below, and its half of the glass roof. */
function side(k: Kit, glass: string, lamps: number[]) {
  const rnd = random(19)
  for (let i = -1; i <= STALLS; i++) {
    const mid = APART * i
    k.box([mid, 4.4, -7.4], [APART, 8.8, 0.2], '#5a4a44', { of: 'plaster', faces: 'f', cell: 0.8 })
    for (const w of [-1, 1]) {
      const at = mid + w * APART * 0.25
      k.box([at, 4.9, -7.28], [1.9, 2.0, 0.04], '#2b4a86', { of: 'glow', faces: 'f', cell: 2, ghost: true, fall: 0.45 })
      k.put(new CircleGeometry(0.95, 20, 0, Math.PI), '#2b4a86', { at: [at, 5.9, -7.26], of: 'glow', ghost: true })
      k.put(new TorusGeometry(1.02, 0.11, 6, 22, Math.PI), stone, { at: [at, 5.9, -7.2], of: 'plaster' })
      for (const s of [-1, 1]) k.box([at + s * 1.02, 4.9, -7.2], [0.2, 2.0, 0.2], stone, { of: 'plaster', cell: 0.7 })
      for (const s of [-0.32, 0.32]) k.box([at + s, 5.3, -7.2], [0.05, 2.9, 0.05], '#1d2a33', { of: 'metal', cell: 3, ghost: true })
      k.box([at, 5.9, -7.2], [2.0, 0.06, 0.05], '#1d2a33', { of: 'metal', cell: 3, ghost: true })
      k.box([at, 1.5, -6.9], [3.3, 3.0, 0.7], ['#4d6a78', '#7a4438', '#5a6a44', '#6b5273'][Math.floor(rnd() * 4)], { of: 'wood', cell: 0.6, faces: 'flr' })
      for (let r = 0; r < 13; r++) k.box([at, 0.35 + r * 0.18, -6.52], [2.8, 0.03, 0.05], '#1f2430', { cell: 3, faces: 'ft', ghost: true })
      k.box([at, 3.1, -6.6], [3.5, 0.3, 1.3], '#3b2c26', { of: 'wood', cell: 0.6 })
    }
  }
  for (const i of lamps) k.inside({ at: [APART * i, 4.0, -7.3], scale: 2.4 }, () => gooseneck(k, 0, 0, 0, 16))
  // the roof: ribs from the wall up to the ridge, long bars under them, and glass with the last blue of the evening
  k.inside({ at: [0, 9.68, MIDDLE - HALF / 2], turn: [-0.24, 0, 0] }, () => {
    for (let x = FROM; x < TO; x += 2.2) {
      k.box([x, -0.12, 0], [0.12, 0.16, 10.9], iron, { of: 'metal', faces: 'lrb', cell: 1.4, ghost: true })
      k.box([x + 1.1, 0, 0], [2.2, 0.02, 10.9], glass, { of: 'glow', faces: 'b', cell: 3, ghost: true, fall: 0.5 })
    }
    for (const z of [-2.7, 0, 2.7]) k.box([(FROM + TO) / 2, -0.22, z], [TO - FROM, 0.08, 0.1], iron, { of: 'metal', faces: 'fkb', cell: 2.2, ghost: true })
  })
}

/** A gable end: a fan window as wide as the aisle, and the gate under it, with the lights of the street outside. */
function end(k: Kit) {
  const top = new Shape().moveTo(-HALF, 0).lineTo(HALF, 0).lineTo(0, 2.6)
  k.box([0, 4.25, 0], [HALF * 2, 8.5, 0.2], '#5a4a44', { of: 'plaster', faces: 'f', cell: 0.8 })
  k.put(new ShapeGeometry(top), '#5a4a44', { at: [0, 8.5, 0.1], of: 'plaster' })
  k.put(new CircleGeometry(4.3, 32, 0, Math.PI), '#3a62ad', { at: [0, 4.7, 0.12], of: 'glow', ghost: true })
  k.put(new TorusGeometry(4.45, 0.2, 6, 36, Math.PI), stone, { at: [0, 4.7, 0.16], of: 'plaster' })
  k.box([0, 4.6, 0.2], [9.4, 0.26, 0.4], stone, { of: 'plaster', cell: 0.8 })
  k.put(new TorusGeometry(2.5, 0.06, 4, 24, Math.PI), '#1d2a33', { at: [0, 4.7, 0.18], of: 'metal', ghost: true })
  for (let r = 1; r < 8; r++) { const [c, s] = [Math.cos((r * Math.PI) / 8), Math.sin((r * Math.PI) / 8)]; rod(k, [c * 0.8, 4.7 + s * 0.8, 0.18], [c * 4.3, 4.7 + s * 4.3, 0.18], 0.06, '#1d2a33') }
  k.box([0, 1.75, 0.12], [3.0, 3.5, 0.04], '#b8661f', { of: 'glow', faces: 'f', cell: 1, ghost: true, fall: 0.35 })
  for (let b = -4; b <= 4; b++) rod(k, [b * 0.33, 0, 0.2], [b * 0.33, 3.5, 0.2], 0.035, '#1d2a33')
  for (const y of [0.3, 1.9, 3.2]) k.box([0, y, 0.2], [3.0, 0.1, 0.05], '#1d2a33', { of: 'metal', cell: 3, ghost: true })
  for (const s of [-1, 1]) {
    k.box([s * 1.65, 1.8, 0.2], [0.3, 3.6, 0.4], stone, { of: 'plaster', cell: 0.6 })
    k.box([s * 5.6, 1.5, 0.4], [4.2, 3.0, 0.7], s < 0 ? '#4d6a78' : '#7a4438', { of: 'wood', cell: 0.6, faces: 'flr' })
    k.put(new SphereGeometry(0.12, 10, 8), '#ffd9a0', { at: [s * 2.3, 3.5, 0.6], of: 'glow', ghost: true })
    k.lamp({ at: [s * 2.3, 3.4, 0.8], color: LAMP, power: 14, r: 0.14 })
  }
  k.box([0, 3.65, 0.2], [3.6, 0.3, 0.4], stone, { of: 'plaster', cell: 0.6 })
  k.lamp({ at: [0, 1.75, 0.2], color: WARM, power: 20, across: [2.8, 0, 0], up: [0, 3.3, 0] })
}

function hall() {
  const k = new Kit()
  const [mid, long] = [(FROM + TO) / 2, TO - FROM]
  // the floor: worn stone, and a drain that runs along in front of the stalls
  k.box([mid, -0.05, MIDDLE], [long, 0.1, HALF * 2], '#7a6e62', { of: 'paving', faces: 't', cell: 0.8 })
  k.box([mid, 0.005, 2.7], [long, 0.02, 0.16], '#2c2a2b', { of: 'metal', faces: 't', cell: 0.6, ghost: true })
  // iron columns, and an arch from each to the next
  for (let i = 0; i <= STALLS; i++) k.inside({ at: [APART * (i - 0.5), 0, -2.5] }, () => {
    k.box([0, 0.25, 0], [0.6, 0.5, 0.6], '#5d564f', { of: 'plaster' })
    k.put(tube(0.2, 0.3, 14, 0.14), iron, { at: [0, 0.64, 0], of: 'metal' })
    k.put(new CylinderGeometry(0.11, 0.13, 4.0, 14, 9), iron, { at: [0, 2.75, 0], of: 'metal' })
    for (const y of [1.0, 4.5, 4.86]) k.put(new TorusGeometry(0.15, 0.035, 6, 16), brass, { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], of: 'metal', ghost: true })
    k.put(tube(0.12, 0.34, 14, 0.24), iron, { at: [0, 4.92, 0], of: 'metal' })
    k.box([0, 5.14, 0], [0.56, 0.1, 0.56], iron, { of: 'metal' })
    k.box([0, 7.3, 0], [0.2, 4.3, 0.2], iron, { of: 'metal', cell: 0.5 })
  })
  for (let i = -1; i <= STALLS; i++) {
    k.inside({ at: [APART * i, 5.1, -2.5] }, () => hoops(k, APART / 2 - 0.16, 0.66, 20))
    // enamel lamps on long rods, straight down from the ridge
    k.inside({ at: [APART * i, 0, MIDDLE] }, () => {
      rod(k, [0, 10.9, 0], [0, 6.72, 0], 0.014, '#1b1c20')
      k.put(new ConeGeometry(0.46, 0.3, 20, 1, true), iron, { at: [0, 6.62, 0], of: 'metal' })
      k.put(new SphereGeometry(0.13, 12, 9), '#ffd9a0', { at: [0, 6.48, 0], of: 'glow', ghost: true })
      k.lamp({ at: [0, 6.3, 0], color: LAMP, power: 52, r: 0.16 })
    })
    bulbs(k, [APART * (i - 0.5) + 0.1, 5.5, 1.5], [APART * (i + 0.5) - 0.1, 5.5, 1.5], 0.55, 17, { power: 0.25 })
  }
  side(k, '#22386b', [-1, 1, 3, 5])
  return k
}

/** What shows when one looks along the hall: its other side, both ends, and the arches that carry the roof. */
function across() {
  const k = new Kit()
  k.inside({ at: [0, 0, MIDDLE * 2], scale: [1, 1, -1] }, () => side(k, '#1b2e5b', [-1, 1]))
  k.inside({ at: [TO, 0, MIDDLE], turn: [0, -Math.PI / 2, 0] }, () => end(k))
  k.inside({ at: [FROM, 0, MIDDLE], turn: [0, Math.PI / 2, 0] }, () => end(k))
  k.box([(FROM + TO) / 2, 10.85, MIDDLE], [TO - FROM, 0.26, 0.2], iron, { of: 'metal', faces: 'fkb', cell: 2.2, ghost: true })
  for (let i = 0; i <= STALLS; i++) k.inside({ at: [APART * (i - 0.5), 5.1, MIDDLE], turn: [0, Math.PI / 2, 0] }, () => {
    hoops(k, HALF - 0.1, 0.47, 28)
    rod(k, [0, 4.84, 0], [0, 5.75, 0], 0.05, iron)
  })
  return k
}

/** What traders leave between their stalls: spices in heaps, crates of fruit, sacks, a scale. */
function between() {
  const k = new Kit()
  const rnd = random(41)
  const spices = ['#d9921e', '#b3301f', '#7f8a34', '#a8622a', '#c9b28a', '#8a2f2a']
  const fruit = ['#dd8a2a', '#b8372f', '#7f9f3a', '#e2bb3e', '#8c3f63']
  const sack = (x: number, z: number, r: number, ink: string) => {
    k.put(new CylinderGeometry(r, r * 0.92, 0.5, 16, 2), '#a88a5e', { at: [x, 0.25, z], of: 'cloth' })
    k.put(new TorusGeometry(r * 0.97, 0.05, 6, 18), '#b99a6c', { at: [x, 0.5, z], turn: [Math.PI / 2, 0, 0], of: 'cloth' })
    k.put(new ConeGeometry(r * 0.95, r * 1.05, 22, 3), ink, { at: [x, 0.5 + r * 0.5, z] })
  }
  const crate = (x: number, y: number, z: number, turn: number, ink: string) => k.inside({ at: [x, y, z], turn: [0, turn, 0] }, () => {
    for (const s of [-1, 1]) {
      for (const h of [0.07, 0.19, 0.31]) { k.box([0, h, s * 0.24], [0.74, 0.09, 0.02], '#9b7146', { of: 'wood', cell: 0.4 }); k.box([s * 0.36, h, 0], [0.02, 0.09, 0.48], '#9b7146', { of: 'wood', cell: 0.4 }) }
    }
    k.box([0, 0.03, 0], [0.72, 0.03, 0.46], '#6e4f32', { of: 'wood' })
    for (let i = 0; i < 22; i++) k.put(new SphereGeometry(0.074, 8, 6), ink, { at: [(rnd() - 0.5) * 0.58, 0.27 + rnd() * 0.12, (rnd() - 0.5) * 0.34], ghost: true })
  })
  for (let i = 0; i <= STALLS; i++) {
    const x = APART * (i - 0.5)
    const c = i % 2
    sack(x - 0.62, 1.15, 0.36, spices[(i * 2) % 6])
    sack(x + 0.2, 1.35, 0.34, spices[(i * 2 + 1) % 6])
    if (c) sack(x - 0.2, 0.42, 0.34, spices[(i * 2 + 3) % 6])
    crate(x + (c ? 0.72 : -0.1), 0, 0.3, 0.15, fruit[i % 5])
    crate(x + (c ? 0.7 : -0.06), 0.36, 0.28, -0.08, fruit[(i + 2) % 5])
    if (!c) crate(x + 0.76, 0, 0.62, -0.3, fruit[(i + 3) % 5])
  }
  return k
}

export default function market(): Pieces {
  const pieces: Pieces = { hall: hall(), across: across(), between: between() }
  paints.forEach((paint, i) => {
    const k = new Kit()
    k.inside({ at: [i * APART, 0, 0] }, () => { stall(k, paint); goods[i](k) })
    pieces[`stall${i}`] = k
  })
  return pieces
}
