/** The website mall: a round hall with a polished floor, and in the middle a merry-go-round with screens for seats. */
import { ConeGeometry, CylinderGeometry, LatheGeometry, RingGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { Kit, type Pieces, type Point } from '../scene/kit.ts'
import { bulbs, LAMP, rod, tube, WARM } from '../scene/parts.ts'
import { SEATS } from './plan.ts'

/** From the middle to the screens, in metres. */
export const FAR = 6.6
const TAU = Math.PI * 2
const [red, cream, brass, wine] = ['#a5303a', '#ecdcb8', '#c79a4f', '#5a1c2a']

const spot = (a: number, r: number, y: number): Point => [Math.sin(a) * r, y, Math.cos(a) * r]
/** A band round the middle, cut into `n` parts that take turns in colour. */
function band(k: Kit, n: number, [r0, r1]: [number, number], [y0, y1]: [number, number], inks: string[], of: 'cloth' | 'wood' | 'plaster' | 'metal' = 'wood', rows = 1, bends = 3) {
  for (let i = 0; i < n; i++) k.put(new CylinderGeometry(r1, r0, y1 - y0, bends, rows, true, (i * TAU) / n, TAU / n), inks[i % inks.length], { at: [0, (y0 + y1) / 2, 0], of })
}
const ring = (k: Kit, r0: number, r1: number, y: number, ink: string, { rings = 4, bends = 72, of = 'wood' as 'wood' | 'plain' | 'metal', down = false, from = 0, wide = TAU } = {}) =>
  k.put(new RingGeometry(r0, r1, bends, rings, from, wide), ink, { at: [0, y, 0], turn: [down ? Math.PI / 2 : -Math.PI / 2, 0, 0], of })

function floor() {
  const k = new Kit()
  // rings of dark stone with thin brass between them, and one ring laid like a chessboard
  const rows: [number, number, string][] = [[0.01, 7.8, '#1c2338'], [7.8, 9.3, '#2a3350'], [9.3, 9.38, '#c79a4f'], [11.3, 11.38, '#c79a4f'], [11.38, 15.6, '#232b44'], [15.6, 15.7, '#8a7040'], [15.7, 34, '#1a2136']]
  for (const [a, b, ink] of rows) ring(k, a, b, 0, ink, { rings: Math.max(1, Math.ceil((b - a) / 0.8)), bends: 96, of: 'plain' })
  for (let i = 0; i < 48; i++) for (let j = 0; j < 2; j++) ring(k, 9.38 + j * 0.96, 10.34 + j * 0.96, 0, (i + j) % 2 ? '#39446a' : '#1a2036', { rings: 1, bends: 2, of: 'plain', from: (i * TAU) / 48, wide: TAU / 48 })
  return k
}

function hall() {
  const k = new Kit()
  const [far, bays, high] = [19, 22, 7.4]
  const w = (TAU * far) / bays
  // only the half that can be seen
  for (let i = 0; i < bays; i++) {
    const a = Math.PI + ((i - (bays - 1) / 2) * TAU) / bays
    if (Math.cos(a) > 0.35) continue
    k.inside({ at: spot(a, far, 0), turn: [0, a + Math.PI, 0] }, () => {
      k.box([0, high / 2, -0.3], [w + 0.1, high, 0.2], '#27324f', { of: 'plaster', faces: 'f', cell: 0.7 })
      k.box([0, 0.55, -0.1], [w, 1.1, 0.16], '#3a2030', { of: 'wood', faces: 'ft', cell: 0.6 })
      k.box([0, 1.14, -0.06], [w, 0.09, 0.26], brass, { of: 'metal', faces: 'ft', cell: 1 })
      // a curtained arch in every bay, and a lamp on the pillar beside it
      for (let f = 0; f < 9; f++) k.box([(f - 4) * 0.36, 2.55, -0.12 + (f % 2) * 0.05], [0.37, 2.8, 0.1], f % 2 ? '#8a2632' : '#741f2b', { of: 'cloth', faces: 'flr', cell: 0.5 })
      k.put(new CylinderGeometry(1.62, 1.62, 0.12, 22, 1, false, 0, Math.PI), '#8a2632', { at: [0, 3.95, -0.13], turn: [-Math.PI / 2, Math.PI / 2, 0], of: 'cloth' })
      k.put(new TorusGeometry(1.7, 0.09, 6, 26, Math.PI), brass, { at: [0, 3.95, -0.04], of: 'metal' })
      for (const s of [-1, 1]) k.box([s * 1.7, 2.55, -0.04], [0.17, 2.8, 0.17], brass, { of: 'metal', cell: 0.7 })
      k.box([w / 2, high / 2, 0], [0.62, high, 0.5], '#45517a', { of: 'plaster', cell: 0.5, faces: 'flr' })
      k.box([w / 2, high - 0.5, 0.06], [0.86, 0.3, 0.7], cream, { of: 'plaster', cell: 0.5 })
      k.box([0, high - 0.12, 0.05], [w + 0.2, 0.3, 0.6], cream, { of: 'plaster', cell: 0.6 })
      k.put(tube(0.05, 0.22, 8, 0.1), brass, { at: [w / 2, 3.0, 0.36], of: 'metal' })
      k.put(new SphereGeometry(0.13, 12, 9), '#ffd9a0', { at: [w / 2, 3.2, 0.36], of: 'glow', ghost: true })
      k.lamp({ at: [w / 2, 3.2, 0.62], color: LAMP, power: 9, r: 0.12 })
    })
    // strings of light from the top of the ride out to the wall, like at a mela
    bulbs(k, spot(a, far - 0.4, high - 0.2), spot(a, 1.2, 10.2), 1.5, 17, { power: 0, size: 0.06 })
  }
  // a low rope round the ride
  const posts = 26
  for (let i = 0; i < posts; i++) {
    const [a, b] = [(i * TAU) / posts, ((i + 1) * TAU) / posts]
    const at = spot(a, 9.0, 0)
    k.inside({ at }, () => {
      k.put(tube(0.17, 0.05, 14, 0.12), brass, { at: [0, 0.03, 0], of: 'metal' })
      k.put(tube(0.028, 0.86, 8), brass, { at: [0, 0.46, 0], of: 'metal' })
      k.put(new SphereGeometry(0.055, 10, 7), brass, { at: [0, 0.92, 0], of: 'metal' })
    })
    let last = spot(a, 9.0, 0.84)
    for (let s = 1; s <= 6; s++) {
      const t = s / 6
      const here = spot(a + (b - a) * t, 9.0, 0.84 - 0.2 * 4 * t * (1 - t))
      rod(k, last, here, 0.026, '#8f1f2d', { of: 'cloth', round: 6 })
      last = here
    }
  }
  return k
}

/** Everything that turns, apart from the screens and their riders. */
function ride() {
  const k = new Kit()
  // the deck, its steps, and a painted rim
  ring(k, 7.6, 8.25, 0.2, '#6d4a30', { rings: 1 })
  band(k, 36, [8.25, 8.25], [0, 0.2], [wine, wine, brass], 'wood')
  band(k, 48, [7.6, 7.6], [0.2, 0.46], [red, cream], 'wood')
  ring(k, 1.7, 7.6, 0.46, '#8a603c', { rings: 11 })
  for (let i = 0; i < 48; i++) k.put(new SphereGeometry(0.045, 7, 5), '#ffcf8a', { at: spot(((i + 0.5) * TAU) / 48, 7.64, 0.34), of: 'glow', ghost: true })
  // the drum in the middle, with tall mirrors
  band(k, 12, [1.75, 1.75], [0.46, 5.3], ['#8f2f3a', '#e3cd9c'], 'wood', 12, 2)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * TAU) / 12
    k.inside({ at: spot(a, 1.74, 0), turn: [0, a, 0] }, () => {
      k.box([0, 2.7, 0.03], [0.56, 3.1, 0.03], '#8fa3c4', { of: 'metal', cell: 0.5 })
      for (const s of [-1, 1]) k.box([s * 0.31, 2.7, 0.05], [0.06, 3.2, 0.06], brass, { of: 'metal', cell: 1 })
      for (let b = 0; b < 7; b++) k.put(new SphereGeometry(0.035, 6, 5), '#ffd08a', { at: [0.42, 1.2 + b * 0.5, 0.05], of: 'glow', ghost: true })
    })
  }
  // underneath the roof: planks, arms and lamps
  ring(k, 1.6, 7.7, 5.32, '#a5764a', { rings: 9, down: true })
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    rod(k, spot(a, 1.7, 5.18), spot(a, 7.6, 5.18), 0.055, brass, { round: 7 })
    for (let b = 1; b < 8; b++) k.put(new SphereGeometry(0.04, 6, 5), '#ffd08a', { at: spot(a, 1.8 + b * 0.74, 5.09), of: 'glow', ghost: true })
  }
  for (let i = 0; i < SEATS; i++) {
    const a = ((i + 0.5) * TAU) / SEATS
    k.lamp({ at: spot(a, 4.2, 4.9), color: WARM, power: 20, r: 0.3 })
    k.lamp({ at: spot(a, 7.95, 4.75), color: LAMP, power: 9, r: 0.2 })
    k.lamp({ at: spot(a - TAU / 12, 8.35, 5.0), color: LAMP, power: 9, r: 0.2 })
    // what the screens throw on the floor in front of them
    const [s, c] = [Math.sin(a - TAU / 12), Math.cos(a - TAU / 12)]
    k.lamp({ at: spot(a - TAU / 12, FAR + 0.55, 2.4), color: '#d6e0ff', power: 9, across: [c * 2, 0, -s * 2], up: [0, 1.3, 0] })
  }
  // the painted edge of the roof: twenty-four shields with scallops, bulbs above and below
  band(k, 24, [7.95, 7.95], [4.95, 5.62], [red, cream], 'cloth', 2)
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) * TAU) / 24
    k.inside({ at: spot(a, 7.93, 4.95), turn: [0, a, 0] }, () => {
      k.put(new CylinderGeometry(1.03, 1.03, 0.03, 14, 1, false, Math.PI / 2, Math.PI), i % 2 ? cream : red, { turn: [Math.PI / 2, 0, 0], scale: [1, 1, 0.36], of: 'cloth' })
      k.put(new TorusGeometry(0.19, 0.03, 6, 18), brass, { at: [0, 0.34, 0.06], of: 'metal' })
      k.put(new SphereGeometry(0.15, 12, 8), '#8fa3c4', { at: [0, 0.34, 0.02], scale: [1, 1, 0.35], of: 'metal' })
    })
  }
  for (const [y, n] of [[5.66, 60], [4.93, 48]]) for (let i = 0; i < n; i++) k.put(new SphereGeometry(0.05, 7, 5), '#ffd08a', { at: spot(((i + 0.5) * TAU) / n, 8.02, y), of: 'glow', ghost: true })
  k.put(new TorusGeometry(7.98, 0.05, 6, 72), brass, { at: [0, 5.64, 0], turn: [Math.PI / 2, 0, 0], of: 'metal' })
  // the roof: a tent that swings up to a little drum with a flag
  const line = [[8.15, 5.6], [6.6, 6.25], [5.0, 6.75], [3.3, 7.35], [1.9, 8.1], [1.0, 9.0]].map(([r, y]) => new Vector2(r, y))
  for (let i = 0; i < 24; i++) k.put(new LatheGeometry(line, 2, (i * TAU) / 24, TAU / 24), i % 2 ? cream : red, { of: 'cloth' })
  band(k, 12, [1.0, 1.0], [9.0, 9.5], [cream, red], 'cloth')
  k.put(new ConeGeometry(1.15, 0.9, 24), red, { at: [0, 9.95, 0], of: 'cloth' })
  k.put(new SphereGeometry(0.14, 12, 9), brass, { at: [0, 10.5, 0], of: 'metal' })
  rod(k, [0, 10.4, 0], [0, 11.5, 0], 0.03, brass)
  return k
}

export default function websites(): Pieces {
  return { floor: floor(), hall: hall(), ride: ride() }
}
