/** The buildings, each in its own coordinates: the middle of its front is 0, the pavement is at 0.2. */
import { BufferAttribute, BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, RingGeometry, SphereGeometry, TorusGeometry } from 'three'
import { random, type Kit, type Point } from '../scene/kit.ts'
import { arch, awning, bulbs, cornice, disc, frame, gooseneck, LAMP, louvre, pane, plant, rail, rod, room, round, tube, wall, WARM, type Span } from '../scene/parts.ts'
import { den } from './den.ts'
import { chair, guitar, keys } from './home.ts'

const FLOOR = 0.2
type Hole = [number, number, number, number]

/** A quarter of a flat ring, for the ledges of a round corner. */
class RingArc extends RingGeometry {
  constructor(from: number, to: number, down = false) {
    super(from, to, 10, 1, down ? Math.PI / 2 : Math.PI, Math.PI / 2)
    this.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
  }
}

/** Side walls, back and flat roof of a building, so it stands on its own. */
function shell(k: Kit, half: number, top: number, color: string, deep = 2.6) {
  for (const s of [-1, 1]) k.box([s * (half - 0.12), (FLOOR + top) / 2, -deep / 2 - 0.12], [0.24, top - FLOOR, deep - 0.24], color, { of: 'plaster', faces: s < 0 ? 'l' : 'r', cell: 0.55 })
  k.box([0, (FLOOR + top) / 2, -deep - 0.06], [half * 2, top - FLOOR, 0.12], color, { of: 'plaster', faces: 'k', cell: 3 })
  k.box([0, top - 0.05, -deep / 2], [half * 2, 0.1, deep], '#5f5a55', { of: 'plaster', faces: 't', cell: 0.7 })
}

const bag = (k: Kit, at: Point, size: Point, color: string, strap = '#2a211c') => {
  const [w, h, d] = size
  k.box(at, size, color, { cell: 9 })
  k.box([at[0], at[1] + h * 0.18, at[2] + d / 2 + 0.006], [w, 0.022, 0.012], strap, { cell: 9, faces: 'f', ghost: true })
  k.put(new TorusGeometry(w * 0.24, 0.012, 4, 9, Math.PI), strap, { at: [at[0], at[1] + h / 2, at[2]], ghost: true })
}

const trolley = (k: Kit, at: Point, size: Point, color: string) => k.inside({ at }, () => {
  const [w, h, d] = size
  k.box([0, h / 2 + 0.05, 0], size, color, { cell: 0.4 })
  for (const e of [-0.3, -0.1, 0.1, 0.3]) k.box([e * w, h / 2 + 0.05, d / 2 + 0.008], [w * 0.07, h * 0.86, 0.02], color, { cell: 9, ghost: true })
  for (const e of [-1, 1]) {
    k.put(tube(0.03, 0.03, 8), '#17181b', { at: [e * w * 0.36, 0.03, d * 0.3], turn: [0, 0, Math.PI / 2], ghost: true })
    rod(k, [e * w * 0.22, h, -d * 0.3], [e * w * 0.22, h + 0.32, -d * 0.3], 0.01, '#b9bcc2')
  }
  k.box([0, h + 0.33, -d * 0.3], [w * 0.52, 0.03, 0.03], '#1d1e22', { cell: 9 })
})

/** Mezvo Bags: an old bazaar house with a wooden balcony over a bag shop. */
function mezvo(k: Kit) {
  const [cream, trim, green, wood, crimson] = ['#dccba6', '#efe3c8', '#2c5746', '#6d4327', '#a5222c']
  const rnd = random(5)
  const [first, second] = [3.2, 5.95]
  shell(k, 2.45, second, cream)

  // the shop
  const hole = [-1.95, 1.95, 0.34, 2.52] as [number, number, number, number]
  wall(k, [-2.45, 2.45], [FLOOR, first], 0, cream, { holes: [hole] })
  room(k, [-2.05, 2.05], [0.34, 2.85], [-2.5, -0.2], { floor: '#9a8672', walls: '#efdfbe', ceiling: '#f3ead6' })
  k.box([0, 0.27, 0.06], [4.0, 0.14, 0.34], '#8d857b', { of: 'plaster' })
  k.box([0, 0.235, 0.36], [2.3, 0.075, 0.34], '#7d766d', { of: 'plaster' })
  for (const s of [-1, 1]) {
    k.box([s * 2.2, 1.62, 0.04], [0.36, 2.84, 0.1], trim, { of: 'plaster' })
    k.box([s * 2.2, 0.36, 0.07], [0.44, 0.34, 0.16], trim, { of: 'plaster' })
    k.box([s * 2.2, 2.98, 0.07], [0.44, 0.12, 0.17], trim, { of: 'plaster' })
  }
  // shelves full of bags
  const inks = ['#a43a35', '#c98a2e', '#2f5d7c', '#5c7a4a', '#7c4a68', '#d8c6a4', '#3a3f4e', '#b9603a']
  for (let row = 0; row < 4; row++) {
    const y = 0.86 + row * 0.5
    k.box([0, y, -2.3], [3.9, 0.04, 0.36], wood, { of: 'wood', cell: 0.4 })
    for (let i = 0; i < 9; i++) if (rnd() > 0.1) bag(k, [-1.72 + i * 0.43 + (rnd() - 0.5) * 0.05, y + 0.18, -2.26], [0.27 + rnd() * 0.07, 0.26 + rnd() * 0.07, 0.16], inks[Math.floor(rnd() * inks.length)])
  }
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) {
    const y = 1.0 + row * 0.55
    k.box([s * 1.86, y, -1.35], [0.34, 0.035, 1.3], wood, { of: 'wood', cell: 0.4 })
    for (let i = 0; i < 3; i++) bag(k, [s * 1.84, y + 0.19, -1.78 + i * 0.42], [0.2, 0.3, 0.28], inks[Math.floor(rnd() * inks.length)])
  }
  // the counter
  k.box([-0.35, 0.82, -0.86], [2.0, 0.96, 0.46], wood, { of: 'wood' })
  k.box([-0.35, 1.33, -0.84], [2.12, 0.05, 0.56], '#c9a15e', { of: 'metal', cell: 0.3 })
  for (let i = 0; i < 5; i++) k.box([-1.15 + i * 0.4, 0.82, -0.62], [0.3, 0.7, 0.02], '#7d5130', { of: 'wood', cell: 0.4, faces: 'flrtb' })
  // bags that hang in the doorway
  rod(k, [-1.95, 2.38, -0.16], [1.95, 2.38, -0.16], 0.014, '#b8a27a')
  for (const [x, c, h] of [[-1.62, 0, 0.42], [-1.2, 2, 0.36], [1.12, 1, 0.38], [1.56, 4, 0.46]] as const) {
    rod(k, [x, 2.38, -0.16], [x, 2.24, -0.16], 0.008, '#2a211c')
    bag(k, [x, 2.2 - h / 2, -0.16], [0.32, h, 0.15], inks[c])
  }
  // trolley bags on the pavement
  trolley(k, [1.5, 0.31, 0.52], [0.36, 0.58, 0.24], '#a43a35')
  trolley(k, [1.93, FLOOR, 0.62], [0.42, 0.72, 0.28], '#27405e')
  trolley(k, [2.36, FLOOR, 0.5], [0.34, 0.52, 0.22], '#c98a2e')
  k.lamp({ at: [0, 2.78, -1.3], color: WARM, power: 34, across: [1.3, 0, 0], up: [0, 0, 0.5] })
  for (const x of [-1, 1]) k.box([x, 2.82, -1.3], [1.1, 0.03, 0.14], '#ffe0b0', { of: 'glow', cell: 9, faces: 'b', ghost: true })

  // the sign and its lamps
  k.box([0, 2.86, 0.1], [4.0, 0.56, 0.12], '#7d1720', { cell: 0.2 })
  k.box([0, 3.16, 0.12], [4.12, 0.05, 0.18], '#d9b36a', { cell: 0.3 })
  k.box([0, 2.56, 0.12], [4.12, 0.05, 0.18], '#d9b36a', { cell: 0.3 })
  awning(k, [-2.0, 2.0], 2.52, 0.12, [crimson, '#ecdfc4'], { out: 0.95, drop: 0.36, stripe: 0.286 })

  // the first floor
  cornice(k, [-2.45, 2.45], first, 0, trim, [[0.05, 0.06], [0.1, 0.06], [0.05, 0.05]])
  const door = [-0.5, 0.5, 3.42, 5.3] as [number, number, number, number]
  const windows = [[-1.92, -1.18, 4.06, 5.3], [1.18, 1.92, 4.06, 5.3]] as [number, number, number, number][]
  wall(k, [-2.45, 2.45], [first + 0.17, second], 0, cream, { holes: [door, ...windows] })
  for (const h of [door, ...windows]) {
    const [l, r, b, t] = h
    pane(k, h, -0.16, h === windows[1] ? '#8a4a1c' : '#c9782f', { bars: [1, h === door ? 3 : 2], ink: green, curtain: h === windows[1] ? '#5e3518' : '#e0a45c' })
    frame(k, h, 0, trim, { bar: 0.09, deep: 0.05, of: 'plaster', sill: h !== door })
    // a half round light over each opening
    k.put(new CylinderGeometry((r - l) / 2, (r - l) / 2, 0.02, 16, 1, false, 0, Math.PI), '#b0642a', { at: [(l + r) / 2, t + 0.09, 0.012], turn: [Math.PI / 2, Math.PI / 2, 0], of: 'glow', ghost: true })
    k.put(new TorusGeometry((r - l) / 2 + 0.045, 0.05, 5, 16, Math.PI), trim, { at: [(l + r) / 2, t + 0.08, 0.03], of: 'plaster' })
    for (const a of [0.25, 0.5, 0.75]) rod(k, [(l + r) / 2, t + 0.09, 0.03], [(l + r) / 2 + Math.cos(a * Math.PI) * (r - l) * 0.48, t + 0.09 + Math.sin(a * Math.PI) * (r - l) * 0.48, 0.03], 0.012, green)
    const leaf = (r - l) / 2 + 0.02
    louvre(k, l - 0.02, [b, t], -leaf, 0.05, green, h === door ? 0.5 : 0.22)
    louvre(k, r + 0.02, [b, t], leaf, 0.05, green, h === door ? -0.62 : -0.16)
  }
  // the balcony, all in wood
  k.box([0, 3.33, 0.52], [3.0, 0.1, 1.04], wood, { of: 'wood', cell: 0.3 })
  k.box([0, 3.26, 1.0], [3.06, 0.09, 0.1], '#80522f', { of: 'wood', cell: 0.4 })
  rail(k, [-1.45, 1.45], 3.38, 0.98, 0.8, wood, { every: 0.145 })
  for (const s of [-1, 1]) {
    k.inside({ at: [s * 1.45, 0, 0.98], turn: [0, Math.PI / 2, 0] }, () => rail(k, s > 0 ? [0.06, 0.92] : [0.06, 0.92], 3.38, 0, 0.8, wood, { every: 0.17 }))
    k.box([s * 1.45, 4.3, 0.98], [0.08, 1.84, 0.08], wood, { of: 'wood', cell: 0.5 })
    rod(k, [s * 1.3, 2.98, 0.06], [s * 1.3, 3.27, 0.86], 0.045, wood, { of: 'wood', ghost: false })
  }
  k.box([0, 5.2, 0.98], [3.02, 0.1, 0.08], wood, { of: 'wood', cell: 0.5 })
  for (let i = 0; i < 21; i++) k.put(new CylinderGeometry(0.07, 0.07, 0.02, 8, 1, false, Math.PI / 2, Math.PI), '#80522f', { at: [-1.4 + i * 0.14, 5.15, 0.99], turn: [Math.PI / 2, 0, 0], of: 'wood', ghost: true })
  // its little tiled roof
  k.box([0, 5.42, 0.56], [3.3, 0.05, 1.2], '#a44a30', { of: 'tiles', turn: [0.36, 0, 0], cell: 0.3 })
  plant(k, [-1.18, 3.38, 0.74], 0.95, { seed: 1, leaf: '#4d7d44' })
  plant(k, [1.2, 3.38, 0.74], 0.8, { seed: 2, leaf: '#5f8c4a', bloom: '#d5476a' })
  plant(k, [0.82, 3.38, 0.78], 0.62, { seed: 4, leaf: '#3f6d44' })
  k.lamp({ at: [0, 4.7, 0.55], color: LAMP, power: 4, r: 0.08 })
  k.put(new SphereGeometry(0.06, 10, 8), '#ffd9a0', { at: [0, 4.88, 0.55], of: 'glow', ghost: true })
  rod(k, [0, 5.4, 0.55], [0, 4.92, 0.55], 0.008, '#1b1c20')

  // the things that end up on every wall here
  k.box([2.14, 3.86, 0.2], [0.5, 0.36, 0.3], '#c9c7c0', { cell: 0.2 })
  for (let i = 0; i < 5; i++) k.box([2.14, 3.74 + i * 0.06, 0.355], [0.42, 0.018, 0.012], '#77797d', { cell: 9, faces: 'f', ghost: true })
  rod(k, [2.34, 3.68, 0.1], [2.34, FLOOR, 0.1], 0.028, '#a09a90', { of: 'plain' })
  rod(k, [-2.36, second, 0.09], [-2.36, FLOOR, 0.09], 0.05, '#7f8f84', { of: 'plain', round: 7, ghost: false })

  // the roof
  const top = cornice(k, [-2.45, 2.45], second, 0, trim, [[0.08, 0.07], [0.18, 0.08], [0.1, 0.05]])
  rail(k, [-2.4, 2.4], top - 0.02, -0.12, 0.52, trim, { every: 0.21, thick: 0.075, of: 'plaster' })
  for (const x of [-2.4, 0, 2.4]) {
    k.box([x, top + 0.3, -0.12], [0.3, 0.66, 0.3], trim, { of: 'plaster' })
    k.put(new SphereGeometry(0.12, 10, 8), trim, { at: [x, top + 0.74, -0.12], of: 'plaster' })
  }
  k.put(tube(0.5, 0.86, 18, 0.47), '#22252b', { at: [1.35, top + 0.95, -1.5] })
  for (const y of [0.62, 0.86, 1.1]) k.put(new TorusGeometry(0.5, 0.02, 5, 18), '#2d3138', { at: [1.35, top + y, -1.5], turn: [Math.PI / 2, 0, 0], ghost: true })
  k.put(tube(0.2, 0.1, 12, 0.16), '#22252b', { at: [1.35, top + 1.42, -1.5] })
  for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) k.box([1.35 + x, top + 0.24, -1.5 + z], [0.1, 0.56, 0.1], '#8a8178', { of: 'plaster', cell: 1 })
  bulbs(k, [-2.4, top + 0.78, -0.02], [0, top + 0.78, -0.02], 0.16, 9)
  bulbs(k, [0, top + 0.78, -0.02], [2.4, top + 0.78, -0.02], 0.16, 9)
}

/** SpaceGrow Media: a small observatory. A brass solar system turns in the shop (see moving.ts), a telescope looks out above. */
function spacegrow(k: Kit) {
  const [grey, pale, indigo, ivory, brass] = ['#93a3b8', '#c3cddb', '#2b2f66', '#d9d2c0', '#b98f4a']
  const [first, second] = [3.25, 4.75]
  const rnd = random(8)
  shell(k, 2.45, second, grey)
  const hole: Hole = [-1.95, 1.95, 0.34, 2.62]
  wall(k, [-2.45, 2.45], [FLOOR, first], 0, grey, { holes: [hole] })
  room(k, [-2.05, 2.05], [0.34, 2.95], [-2.5, -0.2], { floor: '#454a63', walls: '#3b4688', ceiling: '#2a3160' })
  // constellations on the back wall
  for (let i = 0; i < 46; i++) k.box([(rnd() - 0.5) * 3.8, 0.8 + rnd() * 2, -2.44], [0.022, 0.022, 0.01], '#cfe0ff', { of: 'glow', faces: 'f', cell: 9, ghost: true })
  const stars: Point[] = [[-1.5, 2.3, -2.43], [-1.15, 2.45, -2.43], [-0.8, 2.2, -2.43], [-0.95, 1.85, -2.43], [-1.3, 1.9, -2.43], [0.9, 2.4, -2.43], [1.25, 2.15, -2.43], [1.6, 2.35, -2.43], [1.45, 1.8, -2.43]]
  stars.forEach((p, i) => { k.put(new IcosahedronGeometry(0.032), '#e6eeff', { at: p, of: 'glow', ghost: true }); if (i && i !== 5) rod(k, stars[i - 1], p, 0.005, '#7f8fc4', { of: 'glow' }) })
  // the stand of the solar system
  k.put(tube(0.55, 0.12, 20, 0.5), '#5b3b24', { at: [0, 0.4, -1.2], of: 'wood' })
  k.put(tube(0.3, 0.5, 14, 0.12), '#5b3b24', { at: [0, 0.7, -1.2], of: 'wood' })
  k.put(tube(0.045, 0.66, 10), brass, { at: [0, 1.25, -1.2], of: 'metal' })
  k.lamp({ at: [0, 1.62, -1.2], color: '#ffc88a', power: 44, r: 0.2 })
  for (const s of [-1, 1]) { // benches with globes on them
    k.box([s * 1.62, 0.62, -1.5], [0.5, 0.06, 1.2], '#5b3b24', { of: 'wood' })
    k.box([s * 1.62, 0.47, -1.5], [0.44, 0.26, 1.1], '#3c4170', {})
    k.put(new SphereGeometry(0.2, 14, 10), s < 0 ? '#4e7fa8' : '#a86f4e', { at: [s * 1.6, 0.92, -1.3] })
    k.put(new TorusGeometry(0.23, 0.014, 5, 20), brass, { at: [s * 1.6, 0.92, -1.3], turn: [0.4, 0.5, 0.3], of: 'metal', ghost: true })
  }
  // the shop front: indigo frames, brass feet
  for (const x of [-1.93, -0.72, 0.72, 1.93]) k.box([x, 1.48, -0.06], [0.09, 2.28, 0.12], indigo, { of: 'wood', cell: 0.4 })
  k.box([0, 2.2, -0.06], [3.9, 0.08, 0.12], indigo, { of: 'wood', cell: 0.4 })
  k.box([0, 0.4, -0.04], [3.9, 0.13, 0.14], indigo, { of: 'wood', cell: 0.4 })
  k.box([0.56, 1.25, 0.03], [0.03, 0.42, 0.04], brass, { of: 'metal', cell: 9 })
  k.box([0, 0.27, 0.06], [4.0, 0.14, 0.34], '#8a8d95', { of: 'plaster' })
  for (const s of [-1, 1]) {
    k.box([s * 2.2, 1.66, 0.05], [0.34, 2.92, 0.12], pale, { of: 'plaster' })
    for (const y of [0.42, 3.02]) k.box([s * 2.2, y, 0.08], [0.44, 0.16, 0.2], pale, { of: 'plaster' })
  }
  // the sign
  k.box([0, 2.91, 0.1], [4.0, 0.52, 0.14], indigo, { cell: 0.2 })
  for (const y of [2.63, 3.19]) k.box([0, y, 0.12], [4.12, 0.05, 0.2], brass, { of: 'metal', cell: 0.3 })
  for (const x of [-1.5, 0, 1.5]) gooseneck(k, x, 3.3, 0.02, 2.2, '#ffd6a0')

  // the upper floor with its round windows
  cornice(k, [-2.45, 2.45], first, 0, pale, [[0.06, 0.07], [0.13, 0.07]])
  wall(k, [-2.45, 2.45], [first + 0.14, second], 0, grey)
  for (const x of [-1.55, 0, 1.55]) {
    k.put(new CircleGeometry(0.4, 28), x ? '#c07a34' : '#5f86c9', { at: [x, 4.05, 0.012], of: 'glow', ghost: true })
    k.put(new TorusGeometry(0.43, 0.06, 6, 30), pale, { at: [x, 4.05, 0.03], of: 'plaster' })
    for (const a of [0, Math.PI / 2]) k.box([x, 4.05, 0.03], [0.03, 0.8, 0.03], indigo, { turn: [0, 0, a], cell: 9 })
  }
  const top = cornice(k, [-2.45, 2.45], second, 0, pale, [[0.08, 0.07], [0.18, 0.08], [0.08, 0.05]])
  rail(k, [-2.4, 2.4], top - 0.02, 0.02, 0.36, pale, { every: 0.2, thick: 0.05, of: 'plaster' })

  // the drum and the dome, open along one slit
  const [cz, r] = [-1.35, 1.42]
  round(k, 0, cz, r, [-1.9, 1.9], [second, 5.95], ivory)
  for (const [y, out] of [[5.0, 0.07], [5.92, 0.12]]) k.put(new TorusGeometry(r + out * 0.4, out, 6, 40), pale, { at: [0, y, cz], turn: [Math.PI / 2, 0, 0], of: 'plaster' })
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.46
    k.inside({ at: [Math.sin(a) * (r + 0.015), 5.45, cz + Math.cos(a) * (r + 0.015)], turn: [0, a, 0] }, () => {
      k.box([0, 0, 0], [0.24, 0.46, 0.02], '#c98a40', { of: 'glow', faces: 'f', cell: 9, fall: 0.5, ghost: true })
      frame(k, [-0.12, 0.12, -0.23, 0.23], 0, pale, { bar: 0.045, deep: 0.04, of: 'plaster' })
      k.box([0, 0, 0.02], [0.022, 0.46, 0.02], indigo, { cell: 9, faces: 'flr' })
    })
  }
  const [slit, half] = [Math.PI / 2 - 0.42, 0.21] // the slit looks up to the left, over the words
  k.put(new SphereGeometry(r, 34, 12, slit + half, Math.PI * 2 - half * 2, 0, Math.PI / 2), ivory, { at: [0, 5.98, cz], of: 'plaster' })
  k.put(new SphereGeometry(r - 0.05, 30, 8, slit + half, Math.PI * 2 - half * 2, 0, Math.PI / 2), '#33396b', { at: [0, 5.98, cz], ghost: true })
  for (const e of [-1, 1]) {
    const a = slit + e * half
    let last: Point | undefined
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * (Math.PI / 2)
      const p: Point = [-Math.cos(a) * Math.sin(t) * (r + 0.02), 5.98 + Math.cos(t) * (r + 0.02), cz + Math.sin(a) * Math.sin(t) * (r + 0.02)]
      if (last) rod(k, last, p, 0.035, brass, { round: 6 })
      last = p
    }
  }
  k.lamp({ at: [-0.35, 6.2, cz + 0.3], color: '#ff9f57', power: 5, r: 0.1 })
  k.put(new SphereGeometry(0.07, 10, 8), brass, { at: [0, 5.98 + r + 0.04, cz], of: 'metal' })
  // a dish on the parapet
  k.put(new SphereGeometry(0.34, 14, 5, 0, Math.PI * 2, 0, 0.9), '#c9ccd2', { at: [1.95, 5.42, -0.4], turn: [2.2, 0.5, 0], of: 'metal' })
  rod(k, [1.95, 4.95, -0.4], [1.95, 5.38, -0.4], 0.025, '#77797d')
  plant(k, [-2.1, FLOOR, 0.45], 1.25, { seed: 6, pot: '#c3cddb', leaf: '#4c7a55' })
}

/** Dispatch Desk: Marine Drive Art Deco, with a rounded corner and a packing line that needs three stamps. */
function dispatch(k: Kit) {
  const [cream, teal, dark, white] = ['#dfd3b8', '#2f7d78', '#1f4a4b', '#efe7d4']
  const rnd = random(21)
  const [first, second] = [3.2, 5.75]
  // upper floors: a flat front that turns the left corner in a quarter circle
  const [r, cx] = [1.25, -1.2]
  shell(k, 2.45, first, cream)
  k.box([2.33, (first + second) / 2, -1.36], [0.24, second - first, 2.3], cream, { of: 'plaster', faces: 'r', cell: 0.55 })
  k.box([0, second - 0.05, -1.3], [4.9, 0.1, 2.6], '#5f5a55', { of: 'plaster', faces: 't', cell: 0.7 })

  // the packing hall
  const hole: Hole = [-2.05, 1.12, 0.34, 2.62]
  wall(k, [-2.45, 2.45], [FLOOR, first], 0, cream, { holes: [hole, [1.5, 2.12, 0.34, 2.4]] })
  room(k, [-2.15, 1.2], [0.34, 2.9], [-2.5, -0.2], { floor: '#7d8a84', walls: '#e9e2cc', ceiling: '#f2ecdb' })
  k.box([-0.47, 1.0, -2.43], [3.3, 1.3, 0.03], teal, { of: 'plaster', faces: 'f' })
  // shelves of parcels
  for (let row = 0; row < 3; row++) {
    const y = 1.42 + row * 0.46
    k.box([-0.47, y, -2.28], [3.2, 0.035, 0.4], '#7b8a8c', { of: 'metal', cell: 0.4 })
    for (let i = 0; i < 8; i++) {
      if (rnd() < 0.14) continue
      const [w, h] = [0.24 + rnd() * 0.13, 0.2 + rnd() * 0.16]
      const x = -1.85 + i * 0.4
      k.box([x, y + 0.02 + h / 2, -2.24], [w, h, 0.28], ['#b98a56', '#a87a48', '#c59b67', '#9a6f45'][Math.floor(rnd() * 4)], { cell: 9 })
      k.box([x, y + 0.02 + h / 2, -2.096], [0.05, h, 0.006], '#dcc79f', { cell: 9, faces: 'f', ghost: true })
    }
  }
  // the belt
  k.box([-0.46, 0.98, -0.95], [3.2, 0.09, 0.56], '#25272c', { of: 'cloth', cell: 0.3 })
  for (const z of [-0.655, -1.245]) k.box([-0.46, 0.99, z], [3.24, 0.15, 0.035], teal, { of: 'metal', cell: 0.4 })
  for (let i = 0; i < 5; i++) for (const z of [-0.72, -1.18]) k.box([-1.86 + i * 0.7, 0.63, z], [0.06, 0.6, 0.06], '#5b666b', { of: 'metal', cell: 9 })
  for (let i = 0; i < 16; i++) k.put(tube(0.036, 0.03, 8), '#aeb6b8', { at: [-1.96 + i * 0.2, 0.92, -0.632], turn: [Math.PI / 2, 0, 0], of: 'metal', ghost: true })
  // three stamping gates across it
  for (const x of [-1.35, -0.45, 0.45]) {
    for (const z of [-0.6, -1.3]) k.box([x, 1.44, z], [0.09, 0.98, 0.07], dark, { of: 'metal', cell: 0.5 })
    k.box([x, 1.96, -0.95], [0.34, 0.16, 0.86], dark, { of: 'metal', cell: 0.3 })
    k.box([x, 1.96, -0.512], [0.28, 0.1, 0.012], '#e0b45a', { of: 'metal', cell: 9, faces: 'f', ghost: true })
  }
  k.lamp({ at: [-0.45, 2.84, -1.2], color: WARM, power: 36, across: [1.3, 0, 0], up: [0, 0, 0.5] })
  for (const x of [-1.4, -0.45, 0.5]) k.box([x, 2.87, -1.1], [0.62, 0.03, 0.12], '#ffe6c0', { of: 'glow', cell: 9, faces: 'b', ghost: true })
  // the door in the tower
  k.box([1.81, 1.37, -0.14], [0.62, 2.06, 0.05], teal, { of: 'wood' })
  k.put(new CircleGeometry(0.17, 24), '#d08a3c', { at: [1.81, 1.86, -0.112], of: 'glow', ghost: true })
  k.put(new TorusGeometry(0.18, 0.022, 5, 24), '#c9b37a', { at: [1.81, 1.86, -0.105], of: 'metal', ghost: true })
  k.box([2.03, 1.32, -0.09], [0.03, 0.3, 0.05], '#c9b37a', { of: 'metal', cell: 9 })
  k.box([0, 0.27, 0.06], [4.4, 0.14, 0.34], '#8d877b', { of: 'plaster' })

  // the sign band, held between two fins
  k.box([-0.55, 2.94, 0.12], [3.3, 0.5, 0.18], '#124440', { cell: 0.2 })
  for (const y of [2.67, 3.2]) k.box([-0.55, y, 0.14], [3.4, 0.045, 0.24], white, { of: 'plaster', cell: 0.3 })
  for (const x of [-1.7, -0.55, 0.6]) gooseneck(k, x, 3.27, 0.08, 2.2)

  // the upper floor: bands, a strip of windows, and the round corner
  const band = (y: number, high: number, out: number, color: string) => {
    k.box([(cx + 1.32) / 2, y + high / 2, out / 2 - 0.05], [1.32 - cx, high, out + 0.1], color, { of: 'plaster', cell: 0.26 })
    round(k, cx, -r, r + out, [-Math.PI / 2, 0], [y, y + high], color)
    k.put(new RingArc(r - 0.05, r + out), color, { at: [cx, y + high, -r], of: 'plaster' })
    k.put(new RingArc(r - 0.05, r + out, true), color, { at: [cx, y, -r], of: 'plaster', ghost: true })
  }
  const strip: Hole = [cx, 1.2, 3.95, 4.95]
  wall(k, [cx, 1.35], [first, second], 0, cream, { holes: [strip] })
  round(k, cx, -r, r, [-Math.PI / 2, 0], [first, 3.95], cream)
  round(k, cx, -r, r, [-Math.PI / 2, 0], [4.95, second], cream)
  k.box([(cx + 1.2) / 2, 4.45, -0.18], [1.2 - cx, 1.0, 0.02], '#c47c36', { of: 'glow', faces: 'f', cell: 9, fall: 0.5 })
  round(k, cx, -r, r - 0.12, [-Math.PI / 2, 0], [3.95, 4.95], '#a9652a', { of: 'glow' })
  k.box([0.42, 4.7, -0.165], [0.76, 0.5, 0.01], '#e2c79a', { of: 'glow', faces: 'f', cell: 9, ghost: true }) // a half drawn blind
  for (let i = 0; i <= 6; i++) k.box([cx + (i * (1.2 - cx)) / 6, 4.45, -0.08], [0.045, 1.0, 0.07], dark, { of: 'metal', cell: 0.6 })
  for (let i = 1; i < 6; i++) { const a = (-i * Math.PI) / 12; k.box([cx + Math.sin(a) * (r - 0.05), 4.45, -r + Math.cos(a) * (r - 0.05)], [0.045, 1.0, 0.06], dark, { of: 'metal', turn: [0, a, 0], cell: 0.6 }) }
  k.box([(cx + 1.2) / 2, 4.45, -0.07], [1.2 - cx, 0.04, 0.05], dark, { of: 'metal', cell: 0.6 })
  round(k, cx, -r, r - 0.03, [-Math.PI / 2, 0], [4.43, 4.47], dark, { of: 'metal' })
  band(first, 0.12, 0.34, teal)
  band(3.78, 0.1, 0.12, white)
  band(4.98, 0.11, 0.42, teal)
  band(5.42, 0.05, 0.06, teal)
  band(5.54, 0.05, 0.06, teal)
  band(second, 0.14, 0.2, white)
  rail(k, [cx + 0.1, 1.3], second + 0.12, 0.02, 0.34, '#c9c3b2', { every: 0.5, thick: 0.035, of: 'metal' })

  // the tower that carries the flag
  wall(k, [1.32, 2.45], [first, 6.5], 0.16, cream, { deep: 0.4, ends: 'l' })
  k.box([2.33, 6.1, -0.7], [0.24, 0.8, 1.6], cream, { of: 'plaster', faces: 'rt', cell: 0.6 })
  for (const [x, w] of [[1.6, 0.07], [1.885, 0.16], [2.17, 0.07]]) k.box([x, 4.9, 0.17], [w, 2.3, 0.03], w > 0.1 ? '#e09a4a' : teal, { of: w > 0.1 ? 'glow' : 'plain', cell: 0.5, faces: 'flrt' })
  for (let i = 0; i < 3; i++) k.box([1.885, 6.5 + 0.09 + i * 0.17, 0.0 - i * 0.02], [1.13 - i * 0.26, 0.17, 0.34 - i * 0.05], i % 2 ? teal : white, { of: 'plaster' })
  k.lamp({ at: [1.885, 4.9, 0.36], color: LAMP, power: 5, across: [0.06, 0, 0], up: [0, 1.1, 0], r: 0.1 })
  rod(k, [1.885, 7.0, 0], [1.885, 7.9, 0], 0.02, '#b9bcc2')
  // on the pavement: a hand cart with boxes
  k.inside({ at: [2.62, FLOOR, 0.95], turn: [0, -0.35, 0] }, () => {
    k.box([0, 0.34, 0], [0.62, 0.05, 0.9], '#7a4f2f', { of: 'wood' })
    for (const s of [-1, 1]) {
      k.put(new TorusGeometry(0.2, 0.035, 6, 16), '#1c1d20', { at: [s * 0.37, 0.22, 0.05], turn: [0, Math.PI / 2, 0], ghost: true })
      rod(k, [s * 0.24, 0.36, -0.44], [s * 0.24, 0.98, -0.78], 0.02, '#5b666b')
    }
    rod(k, [-0.24, 0.98, -0.78], [0.24, 0.98, -0.78], 0.02, '#5b666b')
    k.box([-0.03, 0.54, 0.05], [0.5, 0.36, 0.62], '#b98a56', {})
    k.box([0.05, 0.85, 0.0], [0.36, 0.26, 0.42], '#c59b67', {})
    k.box([0.05, 0.85, 0.213], [0.07, 0.26, 0.006], '#e6d3ac', { cell: 9, faces: 'f', ghost: true })
    k.box([-0.03, 0.54, 0.363], [0.07, 0.36, 0.006], '#e6d3ac', { cell: 9, faces: 'f', ghost: true })
  })
}


/** Website Mall: an Art Deco picture house. Its screen and the carousel behind the glass move (see moving.ts). */
function websites(k: Kit) {
  const [rose, cream, brick, brass, dark] = ['#b9796c', '#e8d9bd', '#7e3330', '#c39a55', '#2c2026']
  const half = 3.1
  const [canopy, wing, tower] = [2.86, 5.35, 6.5]
  shell(k, half, wing, rose)
  const hole: Hole = [-2.25, 2.25, 0.3, 2.74]
  wall(k, [-half, half], [FLOOR, canopy], 0, rose, { holes: [hole] })
  room(k, [-2.35, 2.35], [0.3, 2.8], [-2.55, -0.2], { floor: '#6d2f36', walls: '#8c3f45', ceiling: '#e8d2ac' })
  // curtains on both sides of the hall, and the round stage for the carousel
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.put(tube(0.085, 2.45, 8), '#a3323b', { at: [s * (2.24 - i * 0.13), 1.53, -2.34 + (i % 2) * 0.05], of: 'cloth' })
  k.put(tube(1.3, 0.14, 32, 1.24), brass, { at: [0, 0.38, -1.3], of: 'metal' })
  disc(k, 0, 0.46, -1.3, 1.22, '#7a3b2c', { of: 'wood' })
  k.lamp({ at: [0, 2.72, -1.2], color: WARM, power: 40, across: [1.6, 0, 0], up: [0, 0, 0.7] })
  // five glass doors with brass handles
  for (let i = 0; i <= 5; i++) k.box([-2.23 + i * 0.892, 1.52, -0.06], [0.07, 2.44, 0.1], brass, { of: 'metal', cell: 0.6 })
  k.box([0, 2.32, -0.06], [4.5, 0.06, 0.1], brass, { of: 'metal', cell: 0.6 })
  k.box([0, 0.36, -0.05], [4.5, 0.12, 0.12], brass, { of: 'metal', cell: 0.6 })
  for (let i = 0; i < 5; i++) k.box([-1.86 + i * 0.892, 1.3, 0.01], [0.03, 0.5, 0.04], cream, { of: 'metal', cell: 9 })
  // steps
  k.box([0, 0.26, 0.34], [5.0, 0.12, 0.7], '#8d857b', { of: 'plaster' })
  // poster frames on both sides
  for (const s of [-1, 1]) {
    k.box([s * 2.69, 1.58, 0.03], [0.62, 1.62, 0.06], brass, { of: 'metal', cell: 0.5 })
    k.box([s * 2.69, 1.58, 0.063], [0.52, 1.5, 0.01], dark, { faces: 'f', cell: 0.6 })
    k.box([s * 2.69, 0.52, 0.06], [0.74, 0.44, 0.12], brick, { of: 'plaster' })
  }

  // the canopy with its light board and rows of bulbs
  k.box([0, 3.14, 0.72], [6.0, 0.5, 1.5], brick, { cell: 0.3, faces: 'flrt' })
  k.box([0, 2.88, 0.72], [5.9, 0.03, 1.4], '#ffdca4', { of: 'glow', cell: 9, faces: 'b', ghost: true })
  k.box([0, 3.14, 1.485], [5.2, 0.4, 0.03], '#c9a676', { of: 'glow', cell: 9, faces: 'f', ghost: true })
  for (const y of [2.92, 3.36]) k.box([0, y, 0.74], [6.1, 0.045, 1.56], brass, { of: 'metal', cell: 0.5 })
  for (let i = 0; i <= 30; i++) for (const y of [2.92, 3.36]) k.put(new SphereGeometry(0.032, 6, 4), '#ffd08a', { at: [-3.0 + i * 0.2, y, 1.54], of: 'glow', ghost: true })
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (const y of [2.92, 3.36]) k.put(new SphereGeometry(0.032, 6, 4), '#ffd08a', { at: [s * 3.06, y, 0.2 + i * 0.2], of: 'glow', ghost: true })
  k.lamp({ at: [0, 2.8, 0.75], color: LAMP, power: 30, across: [2.6, 0, 0], up: [0, 0, 0.55] })
  k.lamp({ at: [0, 3.14, 1.6], color: '#ffdcae', power: 9, across: [2.4, 0, 0], up: [0, 0.15, 0] })
  k.lamp({ at: [0, 3.46, 1.2], color: LAMP, power: 7, across: [0, 0, 0.3], up: [2.4, 0, 0] })

  // the wings, with glowing slits between flutes
  for (const s of [-1, 1]) {
    const at = (x: number) => s * x
    const span: Span = s < 0 ? [-half, -1.35] : [1.35, half]
    wall(k, span, [canopy, wing], 0, rose)
    for (const x of [1.72, 2.12, 2.52]) {
      k.box([at(x), 4.35, 0.012], [0.12, 1.36, 0.02], '#c97f3c', { of: 'glow', faces: 'f', cell: 9, fall: 0.35, ghost: true })
      for (const e of [-0.1, 0.1]) k.box([at(x) + e, 4.35, 0.05], [0.07, 1.5, 0.1], cream, { of: 'plaster', cell: 0.5 })
    }
    k.box([at(2.88), 4.2, 0.09], [0.26, 2.5, 0.18], brick, { of: 'plaster' })
    round(k, at(2.88), 0.16, 0.13, [-Math.PI / 2, Math.PI / 2], [2.95, 5.5], brick)
    for (const [y, out] of [[5.0, 0.12], [5.16, 0.18]]) k.box([at(2.2), y, out / 2], [1.72, 0.08, out + 0.1], cream, { of: 'plaster', cell: 0.4 })
  }
  cornice(k, [-half, half], wing, 0, cream, [[0.1, 0.09], [0.18, 0.07]])

  // the tower with the screen, stepping up to the fin
  wall(k, [-1.45, 1.45], [canopy, tower], 0.34, cream, { deep: 0.6, ends: 'lrt' })
  k.box([0, 4.72, 0.36], [2.5, 1.86, 0.08], brick, { of: 'plaster' })
  k.box([0, 4.72, 0.42], [2.34, 1.7, 0.06], brass, { of: 'metal', cell: 0.4 })
  k.box([0, 4.72, 0.452], [2.2, 1.56, 0.01], '#101016', { faces: 'f', cell: 9 })
  k.lamp({ at: [0, 4.72, 0.5], color: '#cfe0ff', power: 5, across: [1, 0, 0], up: [0, 0.7, 0] })
  for (const s of [-1, 1]) for (const [x, w] of [[1.36, 0.1]]) k.box([s * x, 4.75, 0.38], [w, 3.0, 0.1], brick, { of: 'plaster', cell: 0.5 })
  for (let i = 0; i < 4; i++) k.box([0, tower + 0.11 + i * 0.22, 0.02 - i * 0.02], [2.5 - i * 0.56, 0.22, 0.56 - i * 0.08], i % 2 ? brick : cream, { of: 'plaster' })
  for (let i = -2; i <= 2; i++) k.box([i * 0.17, 6.25, 0.4], [0.05, 0.46 - Math.abs(i) * 0.07, 0.05], brass, { of: 'metal', cell: 9 })
  // a rope and two posts to queue behind
  for (const x of [-1.9, -0.7, 0.7, 1.9]) {
    k.put(tube(0.13, 0.03, 12), brass, { at: [x, FLOOR + 0.02, 1.5], of: 'metal' })
    k.put(tube(0.02, 0.72, 6), brass, { at: [x, FLOOR + 0.38, 1.5], of: 'metal' })
    k.put(new SphereGeometry(0.045, 8, 6), brass, { at: [x, FLOOR + 0.77, 1.5], of: 'metal' })
  }
  for (const [a, b] of [[-1.9, -0.7], [0.7, 1.9]]) for (let i = 0; i < 8; i++) {
    const p = (t: number): Point => [a + (b - a) * t, FLOOR + 0.68 - 0.7 * t * (1 - t), 1.5]
    rod(k, p(i / 8), p((i + 1) / 8), 0.026, '#8c2430', { of: 'cloth' })
  }
}

/** Stall Market: a stone market hall with three arches, after Crawford Market. The clock shows Mumbai's time. */
function market(k: Kit) {
  const [stone, light, teal, brass] = ['#9a8a76', '#cdbd9f', '#2f6f6b', '#c39a55']
  const half = 3.1
  const top = 4.3
  const rnd = random(33)
  shell(k, half, top, stone, 4.5)
  const arches: [x: number, r: number, spring: number][] = [[-1.98, 0.68, 1.95], [0, 0.98, 2.05], [1.98, 0.68, 1.95]]
  const holes = arches.map(([x, r, y]) => [x - r, x + r, 0.3, y + r + 0.26] as Hole)
  wall(k, [-half, half], [FLOOR, top], 0, stone, { holes, deep: 0.36 })
  for (const [x, r, y] of arches) arch(k, x, y, r, y + r + 0.26, 0, stone, light, { deep: 0.36, stones: r > 0.8 ? 13 : 9 })
  // bands of light stone, and columns with small capitals
  for (const x of [-2.86, -1.14, 1.14, 2.86]) {
    k.put(tube(0.115, 1.42, 12, 0.1), light, { at: [x, 1.15, 0.12], of: 'plaster' })
    for (const [y, w, h] of [[0.36, 0.34, 0.2], [1.9, 0.32, 0.12], [2.0, 0.38, 0.06]]) k.box([x, y, 0.1], [w, h, 0.32], light, { of: 'plaster', cell: 0.3 })
  }
  k.box([0, 0.25, 0.1], [6.3, 0.1, 0.42], '#7d766d', { of: 'plaster' })

  // the hall: bright, warm and full
  room(k, [-2.84, 2.84], [0.3, 3.4], [-4.4, -0.36], { floor: '#8a7a68', walls: '#c9a878', ceiling: '#6a4e36' })
  for (const [x, y, z, power] of [[-1.98, 2.35, -1.4, 7], [0, 2.75, -1.6, 10], [1.98, 2.35, -1.4, 7], [-1, 2.6, -3.2, 6], [1, 2.6, -3.2, 6]]) {
    k.put(new SphereGeometry(0.075, 10, 8), '#ffdca6', { at: [x, y, z], of: 'glow', ghost: true })
    k.put(new ConeGeometry(0.2, 0.12, 14, 1, true), teal, { at: [x, y + 0.1, z], of: 'metal', ghost: true })
    rod(k, [x, y + 0.14, z], [x, 3.4, z], 0.008, '#1b1c20')
    k.lamp({ at: [x, y - 0.12, z], color: WARM, power, r: 0.08 })
  }
  const cloths = [['#b03a34', '#ecdcbc'], ['#2f6f8f', '#ecdcbc'], ['#c98a2e', '#ecdcbc'], ['#4d7a4a', '#ecdcbc'], ['#7c4a78', '#ecdcbc']]
  const heap = (x: number, y: number, z: number, wide: number, ink: string, r = 0.055) => {
    for (let i = 0; i < 16; i++) k.put(new SphereGeometry(r, 7, 5), ink, { at: [x + (rnd() - 0.5) * wide, y + rnd() * 0.12, z + (rnd() - 0.5) * 0.3], ghost: true })
  }
  const fruit = ['#d98a2b', '#b8372f', '#6f9a3c', '#e0b83c', '#8c3f63', '#d3672b']
  const stall = (x: number, z: number, w: number, c: number) => {
    k.box([x, 0.66, z], [w, 0.72, 0.6], '#7d5232', { of: 'wood' })
    k.box([x, 1.05, z + 0.02], [w + 0.08, 0.06, 0.7], '#94643e', { of: 'wood' })
    for (let i = 0; i < 3; i++) heap(x + (i - 1) * w * 0.31, 1.13, z + 0.04, w * 0.24, fruit[(c + i) % 6])
    for (const s of [-1, 1]) rod(k, [x + s * w * 0.48, 1.05, z + 0.3], [x + s * w * 0.48, 2.02, z + 0.3], 0.022, '#5b3b24', { of: 'wood' })
    awning(k, [x - w * 0.54, x + w * 0.54], 2.2, z - 0.25, cloths[c % 5], { out: 0.72, drop: 0.26, stripe: 0.18, edge: 0.12 })
  }
  stall(-2.1, -1.5, 1.15, 0)
  stall(2.1, -1.5, 1.15, 1)
  stall(-1.1, -3.4, 1.3, 2)
  stall(0.75, -3.5, 1.3, 3)
  // little flags across the big arch
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9
    k.put(new CircleGeometry(0.1, 3), ['#b03a34', '#e0b83c', '#2f6f8f', '#4d7a4a'][i % 4], { at: [-0.9 + t * 1.8, 2.52 - 0.8 * t * (1 - t), -0.5], turn: [0, 0, -Math.PI / 2], of: 'cloth', ghost: true })
  }

  // the band with the name, then the gable
  k.box([0, 3.66, 0.08], [3.5, 0.52, 0.14], '#124440', { cell: 0.22 })
  for (const y of [3.38, 3.94]) k.box([0, y, 0.1], [3.62, 0.05, 0.2], brass, { of: 'metal', cell: 0.4 })
  for (const x of [-1.2, 0, 1.2]) gooseneck(k, x, 4.04, 0.04, 2.2)
  for (const s of [-1, 1]) { // round windows left and right of it
    k.put(new CircleGeometry(0.26, 24), '#c07a34', { at: [s * 2.42, 3.66, 0.012], of: 'glow', ghost: true })
    k.put(new TorusGeometry(0.29, 0.05, 6, 26), light, { at: [s * 2.42, 3.66, 0.03], of: 'plaster' })
    for (let i = 0; i < 3; i++) k.box([s * 2.42, 3.66, 0.03], [0.022, 0.52, 0.03], teal, { turn: [0, 0, (i * Math.PI) / 3], cell: 9 })
  }
  cornice(k, [-half, half], top, 0, light, [[0.08, 0.07], [0.16, 0.08]])
  const rows = 11
  for (let i = 0; i < rows; i++) { // the gable, built up in courses
    const w = 3.6 * (1 - i / rows) + 0.35
    k.box([0, top + 0.15 + (i + 0.5) * 0.17, -0.16], [w, 0.172, 0.36], stone, { of: 'plaster', faces: 'flrt', cell: 0.3 })
  }
  for (const s of [-1, 1]) {
    k.inside({ at: [s * 1.02, top + 1.12, -0.12], turn: [0, 0, s * -0.836] }, () => k.box([0, 0, 0], [2.72, 0.12, 0.5], light, { of: 'plaster', cell: 0.35 }))
    // slate roofs behind, and a turret on each end
    k.box([s * 2.4, top + 0.5, -1.4], [1.7, 0.08, 2.6], '#8a4a36', { of: 'tiles', turn: [0.0, 0, s * -0.36], cell: 0.4 })
    k.box([s * 2.82, top + 0.5, -0.2], [0.5, 0.86, 0.5], stone, { of: 'plaster' })
    k.box([s * 2.82, top + 0.96, -0.2], [0.62, 0.08, 0.62], light, { of: 'plaster' })
    k.put(new ConeGeometry(0.42, 0.95, 4), '#8a4a36', { at: [s * 2.82, top + 1.46, -0.2], turn: [0, Math.PI / 4, 0], of: 'tiles' })
    k.put(new SphereGeometry(0.05, 8, 6), brass, { at: [s * 2.82, top + 1.97, -0.2], of: 'metal' })
  }
  // the clock
  k.put(new TorusGeometry(0.44, 0.065, 8, 34), light, { at: [0, top + 1.0, 0.07], of: 'plaster' })
  k.put(new CircleGeometry(0.42, 34), '#e9c98e', { at: [0, top + 1.0, 0.04], of: 'glow', ghost: true })
  for (let i = 0; i < 12; i++) k.box([Math.sin((i * Math.PI) / 6) * 0.34, top + 1.0 + Math.cos((i * Math.PI) / 6) * 0.34, 0.05], [i % 3 ? 0.018 : 0.03, i % 3 ? 0.05 : 0.09, 0.012], '#2b2420', { turn: [0, 0, (-i * Math.PI) / 6], cell: 9, faces: 'f', ghost: true })
  k.lamp({ at: [0, top + 1.0, 0.4], color: '#ffcf96', power: 4, r: 0.2 })
  k.put(new ConeGeometry(0.2, 0.8, 4), '#8a4a36', { at: [0, top + 2.42, -0.16], turn: [0, Math.PI / 4, 0], of: 'tiles' })
  k.put(new SphereGeometry(0.06, 8, 6), brass, { at: [0, top + 2.86, -0.16], of: 'metal' })
  // baskets out on the pavement
  for (const [x, z, c, r] of [[-2.9, 0.7, 0, 0.26], [-2.42, 0.86, 3, 0.22], [2.62, 0.74, 2, 0.26], [3.12, 0.62, 5, 0.22]]) {
    k.put(tube(r * 0.78, 0.22, 14, r), '#a87c4a', { at: [x, FLOOR + 0.11, z], of: 'wood' })
    for (let i = 0; i < 15; i++) { const [a, q] = [rnd() * 6.283, Math.sqrt(rnd()) * r * 0.8]; k.put(new SphereGeometry(0.06, 7, 5), fruit[c], { at: [x + Math.cos(a) * q, FLOOR + 0.23 + (1 - q / r) * 0.09, z + Math.sin(a) * q], ghost: true }) }
  }
}

/** The two screens on the desk: where they stand, how big they are, and how far they are turned. */
export const SCREENS = [[-1.0, 0.8, 0.48, 0.07], [-0.24, 0.6, 0.4, -0.22]] as const

/** A paper star with a light in it, as they hang in the lanes of Khotachiwadi: ten folds in front, ten behind, in two inks. */
function star(k: Kit, at: Point, r: number) {
  const rim = Array.from({ length: 11 }, (_, i): Point => { const [a, far] = [Math.PI / 2 + (i * Math.PI) / 5, i % 2 ? r * 0.46 : r]; return [Math.cos(a) * far, Math.sin(a) * far, 0] })
  for (const [fold, ink] of ['#ffb36b', '#f0603c'].entries()) {
    const corners = rim.slice(1).flatMap((b, i) => (i % 2 === fold ? [[0, 0, r * 0.34], rim[i], b, [0, 0, r * -0.34], b, rim[i]] : [])).flat()
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(corners), 3))
    g.computeVertexNormals()
    k.put(g, ink, { at, of: 'glow', ghost: true })
  }
  const [x, y, z] = at
  rod(k, [x, y + r, z], [x, y + r + 0.22, z], 0.005, '#1b1c20')
  for (const i of [4, 6]) for (const d of [-0.012, 0.012]) rod(k, [x + rim[i][0], y + rim[i][1], z], [x + rim[i][0] + d, y + rim[i][1] - r * 0.6, z], 0.006, '#e8b93a', { of: 'cloth' })
  k.lamp({ at, color: '#ff8a50', power: 2.4, r: 0.1 })
}

/** Nishit's House: a blue and white Khotachiwadi bungalow. The study faces the street. */
function house(k: Kit) {
  const [white, blue, deep, wood] = ['#d9d6cc', '#3f7296', '#2b4f6b', '#6b4630']
  const half = 2.6
  const [low, first, second] = [0.62, 3.35, 5.35]
  const rnd = random(44)
  shell(k, half, second, '#b7c3c9')
  k.box([0, (FLOOR + low) / 2, 0.62], [half * 2, low - FLOOR, 1.36], '#8a8176', { of: 'plaster' })
  k.box([0, low + 0.02, 0.62], [half * 2 + 0.1, 0.05, 1.44], '#a59b8c', { of: 'paving' })
  for (let i = 0; i < 2; i++) k.box([1.75, FLOOR + 0.07 + i * 0.14, 1.72 - i * 0.24], [1.0, 0.14, 0.32 + i * 0.1], '#9b9184', { of: 'plaster' })

  // the study, open to the verandah: a jersey, the desk, a jersey, one behind each part of the window
  const study: Hole = [-2.15, 1.0, 0.98, 2.86]
  const door: Hole = [1.42, 2.1, low + 0.04, 2.72]
  wall(k, [-half, half], [low, first], 0, white, { holes: [study, door] })
  room(k, [-2.3, 1.1], [low + 0.04, 3.1], [-2.5, -0.2], { floor: '#8a5c3a', walls: '#d8c5a2', ceiling: '#efe7d4', of: 'wood' })
  frame(k, study, 0, blue, { bar: 0.1, deep: 0.07 })
  frame(k, door, 0, blue, { bar: 0.09, deep: 0.07 })
  for (const x of [-1.1, -0.05]) k.box([x, 1.92, -0.05], [0.055, 1.88, 0.06], blue, { of: 'wood', cell: 0.6 })
  k.box([-0.575, 2.68, -0.05], [3.15, 0.05, 0.06], blue, { of: 'wood', cell: 0.6 })
  k.box([1.76, 1.66, -0.12], [0.68, 2.04, 0.05], deep, { of: 'wood' })
  for (const y of [1.2, 2.08]) k.box([1.76, y, -0.09], [0.44, 0.62, 0.03], blue, { of: 'wood', cell: 0.4 })
  k.put(new SphereGeometry(0.035, 8, 6), '#c9b37a', { at: [2.0, 1.62, -0.06], of: 'metal' })
  // desk, two screens, a lamp
  const mid = -0.6
  k.box([mid, 1.38, -2.09], [1.6, 0.05, 0.74], wood, { of: 'wood', cell: 0.2 })
  for (const s of [-1, 1]) k.box([mid + s * 0.75, 1.01, -2.09], [0.06, 0.69, 0.64], wood, { of: 'wood', cell: 0.5 })
  for (const [x, w, h, turn] of SCREENS) k.inside({ at: [x, 1.405, -2.24], turn: [0, turn, 0] }, () => {
    k.box([0, 0.1, 0], [0.05, 0.2, 0.04], '#24262c', { cell: 9 })
    k.box([0, 0.01, 0.03], [0.24, 0.02, 0.16], '#24262c', { cell: 9 })
    k.box([0, 0.2 + h / 2, 0.02], [w + 0.05, h + 0.05, 0.04], '#24262c', { cell: 9 })
  })
  k.box([-0.98, 1.416, -1.88], [0.5, 0.02, 0.17], '#a9a9ad', { cell: 0.25 })
  keys(k, [-0.98, 1.432, -1.88], '#eceae6')
  k.box([-0.62, 1.418, -1.88], [0.07, 0.03, 0.11], '#d8d8dc', { cell: 9 })
  k.put(tube(0.04, 0.1, 18, 0.045), '#b03a34', { at: [-1.32, 1.455, -1.98] })
  k.put(new CircleGeometry(0.04, 18), '#a8693a', { at: [-1.32, 1.507, -1.98], turn: [-Math.PI / 2, 0, 0], ghost: true })
  k.put(new TorusGeometry(0.028, 0.0065, 6, 16), '#b03a34', { at: [-1.262, 1.455, -1.965], turn: [0, -0.3, 0], ghost: true })
  k.put(tube(0.065, 0.016, 20, 0.055), blue, { at: [0.12, 1.413, -2.2], of: 'metal' })
  rod(k, [0.12, 1.4, -2.2], [0.12, 1.82, -2.3], 0.014, '#c9b37a')
  k.put(new ConeGeometry(0.13, 0.15, 14, 1, true), blue, { at: [0.08, 1.82, -2.18], turn: [0.5, 0, 0.2], of: 'metal' })
  k.put(new SphereGeometry(0.04, 8, 6), '#ffe0b0', { at: [0.08, 1.77, -2.15], of: 'glow', ghost: true })
  k.lamp({ at: [0.06, 1.72, -2.12], color: LAMP, power: 4.5, r: 0.06 })
  k.lamp({ at: [mid, 3.0, -1.25], color: WARM, power: 30, across: [0.9, 0, 0], up: [0, 0, 0.5] })
  k.put(tube(0.3, 0.2, 24, 0.2), '#f0d9a8', { at: [mid, 2.94, -1.2], of: 'glow', ghost: true })
  k.lamp({ at: [-0.75, 1.75, -2.1], color: '#8fb4ff', power: 3.2, across: [0.6, 0, 0], up: [0, 0.22, 0] })
  chair(k, [-0.78, low + 0.04, -1.42], 0.6, deep)
  // a low shelf for books, with a puzzle, a planet and a plant on top
  for (const x of [0.28, 1.02]) k.box([x, 1.07, -2.32], [0.03, 0.82, 0.3], wood, { of: 'wood', cell: 0.3 })
  for (const y of [0.71, 1.09, 1.48]) k.box([0.65, y, -2.32], [0.77, 0.035, 0.3], wood, { of: 'wood', cell: 0.3 })
  for (const y of [0.73, 1.11]) {
    let x = 0.31
    while (x < 0.95) { const w = 0.03 + rnd() * 0.035; const h = 0.22 + rnd() * 0.1; k.box([x + w / 2, y + h / 2, -2.3], [w, h, 0.2], ['#a5463c', '#c79a42', '#3f7296', '#5c7a4a', '#ddd2bb', '#3a3f4e'][Math.floor(rnd() * 6)], { cell: 9, faces: 'flrt' }); x += w + 0.005 }
  }
  k.inside({ at: [0.42, 1.545, -2.24], turn: [0, 0.6, 0] }, () => {
    k.box([0, 0, 0], [0.095, 0.095, 0.095], '#17181c', { cell: 9 })
    const inks = ['#d9d9d6', '#c33a2c', '#2e6fb0', '#e0b53a', '#3f9a5a', '#dd7a2c']
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const [u, v] = [(a - 1) * 0.03, (b - 1) * 0.03]
      for (const [at, size, faces] of [[[u, v, 0.048], [0.026, 0.026, 0.002], 'f'], [[-0.048, v, u], [0.002, 0.026, 0.026], 'l'], [[u, 0.048, v], [0.026, 0.002, 0.026], 't']] as [Point, Point, string][]) k.box(at, size, inks[Math.floor(rnd() * 6)], { cell: 9, faces, ghost: true })
    }
  })
  k.put(tube(0.035, 0.02, 12), '#24262c', { at: [0.67, 1.507, -2.28] })
  rod(k, [0.67, 1.5, -2.28], [0.67, 1.57, -2.28], 0.008, '#b98f4a')
  k.put(new SphereGeometry(0.062, 18, 12), '#d9b98a', { at: [0.67, 1.625, -2.28] })
  k.put(new RingGeometry(0.08, 0.115, 30), '#e9d3a4', { at: [0.67, 1.625, -2.28], turn: [-1.2, 0.25, 0], ghost: true })
  plant(k, [0.92, 1.497, -2.3], 0.5, { seed: 12, leaf: '#5f8c4a' })
  guitar(k, [-1.94, low + 0.04, -2.16], 0.25)
  k.box([mid, low + 0.055, -1.05], [2.3, 0.02, 1.1], '#8f3f3f', { of: 'cloth' })
  k.box([mid, 2.46, -2.48], [0.6, 0.5, 0.05], wood, { of: 'wood', cell: 0.2 }) // the frame round the planet

  // the verandah: posts, railing, carved boards
  for (const x of [-2.5, -0.9, 0.95, 2.5]) {
    k.box([x, 1.95, 1.2], [0.11, 2.62, 0.11], blue, { of: 'wood', cell: 0.5 })
    k.box([x, 0.86, 1.2], [0.18, 0.42, 0.18], blue, { of: 'wood', cell: 0.5 })
    k.box([x, 3.0, 1.2], [0.19, 0.09, 0.19], blue, { of: 'wood', cell: 0.5 })
    for (const s of [-1, 1]) if (Math.abs(x + s * 0.3) < 2.5) rod(k, [x, 2.72, 1.2], [x + s * 0.36, 3.12, 1.2], 0.026, blue, { of: 'wood' })
  }
  k.box([0, 3.18, 1.2], [5.14, 0.14, 0.12], blue, { of: 'wood' })
  for (let i = 0; i < 26; i++) k.put(new CylinderGeometry(0.1, 0.1, 0.02, 8, 1, false, Math.PI / 2, Math.PI), white, { at: [-2.5 + i * 0.2, 3.11, 1.27], turn: [Math.PI / 2, 0, 0], of: 'wood', ghost: true })
  rail(k, [-2.45, -0.95], low + 0.04, 1.2, 0.66, white, { every: 0.16 })
  rail(k, [-0.85, 0.9], low + 0.04, 1.2, 0.66, white, { every: 0.16 })
  k.box([0, 3.44, 0.62], [5.5, 0.06, 1.62], '#a04a33', { of: 'tiles', turn: [0.2, 0, 0], cell: 0.35 })
  star(k, [-2.74, 2.72, 1.3], 0.27)
  // the helmet for the Trident waits on the rail
  k.inside({ at: [-1.98, low + 0.86, 1.2], turn: [0, 0.5, 0] }, () => {
    const [shell, glass] = [new SphereGeometry(1, 22, 16, 0, Math.PI * 2, 0, 2.3), new SphereGeometry(1.02, 14, 8, 0.75, 1.64, 1.15, 0.72)]
    k.put(shell, '#f2b616', { scale: [0.118, 0.128, 0.14], of: 'lacquer' })
    k.put(glass, '#10141c', { scale: [0.118, 0.128, 0.14], of: 'glass', ghost: true })
    for (const x of [-0.03, 0.03]) k.put(new TorusGeometry(1, 0.05, 5, 26, 2.4), '#121317', { at: [x, 0, 0], scale: [0.131, 0.131, 0.143], turn: [0, Math.PI / 2, 0], of: 'lacquer', ghost: true })
  })
  k.put(new SphereGeometry(0.06, 10, 8), '#ffd9a0', { at: [1.76, 2.92, 0.62], of: 'glow', ghost: true })
  k.lamp({ at: [1.76, 2.84, 0.62], color: LAMP, power: 4, r: 0.07 })
  plant(k, [2.32, low + 0.04, 0.9], 1.1, { seed: 9, leaf: '#4d7d44' })
  plant(k, [-2.25, low + 0.04, 0.6], 1.2, { seed: 10, leaf: '#5f8c4a', bloom: '#e0a43c' })

  den(k, white, blue)
  // the roof: clay tiles, a small gable, a vane
  k.box([0, 6.0, -0.95], [5.9, 0.09, 2.95], '#a8492f', { of: 'tiles', turn: [0.62, 0, 0], cell: 0.35 })
  k.box([0, second + 0.02, 0.24], [5.9, 0.12, 0.08], white, { of: 'wood', cell: 0.5 })
  k.box([0, 6.86, -2.12], [5.95, 0.12, 0.2], '#8a3c28', { of: 'tiles', cell: 0.5 })
  for (let i = 0; i < 8; i++) k.box([0, 5.5 + i * 0.115, -0.18], [1.8 - i * 0.215, 0.12, 0.9], white, { of: 'wood', faces: 'f', cell: 0.4 })
  for (const s of [-1, 1]) k.inside({ at: [s * 0.5, 5.98, -0.35], turn: [0, 0, s * -0.82] }, () => k.box([0, 0, 0], [1.5, 0.07, 1.3], '#a8492f', { of: 'tiles', cell: 0.35 }))
  k.put(new CircleGeometry(0.17, 20), '#c07a34', { at: [0, 5.82, 0.29], of: 'glow', ghost: true })
  k.put(new TorusGeometry(0.18, 0.03, 6, 20), blue, { at: [0, 5.82, 0.29], of: 'wood' })
}

/** The free plot: a fence, bamboo, and one big board that waits for a name. */
function plot(k: Kit) {
  const [sheet, bamboo] = ['#5e7a86', '#b08a50']
  const rnd = random(55)
  k.box([0, 0.23, -1.6], [7, 0.1, 3.6], '#7a5f47', { of: 'plaster', faces: 'ft' })
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) k.box([s * (2.45 + i * 0.13), 1.18, -0.55 + (i % 2) * 0.03], [0.132, 1.8 + (rnd() - 0.5) * 0.03, 0.03], i % 5 === 3 ? '#8a5a3a' : sheet, { of: 'metal', cell: 0.45, faces: 'flrt' })
  for (const s of [-1, 1]) for (const y of [0.5, 1.75]) k.box([s * 3.1, y, -0.5], [1.5, 0.07, 0.05], '#7a4f2f', { of: 'wood', cell: 0.5 })
  // the bamboo frame
  const [x0, x1, y0, y1] = [-2.1, 2.1, 1.75, 4.55]
  for (const z of [-0.35, -1.25]) for (const x of [-2.3, -0.8, 0.8, 2.3]) rod(k, [x + (rnd() - 0.5) * 0.06, 0.2, z], [x + (rnd() - 0.5) * 0.1, 5.5 + rnd() * 0.5, z], 0.052, bamboo, { of: 'wood', round: 7, ghost: false })
  for (const z of [-0.35, -1.25]) for (const y of [1.45, 3.1, 4.85]) rod(k, [-2.75, y + (rnd() - 0.5) * 0.08, z], [2.75, y + (rnd() - 0.5) * 0.08, z], 0.045, bamboo, { of: 'wood', round: 7, ghost: false })
  for (const x of [-2.3, 0.8]) rod(k, [x, 1.45, -0.35], [x + 1.5, 4.85, -1.25], 0.04, bamboo, { of: 'wood', round: 7 })
  for (const x of [-2.3, -0.8, 0.8, 2.3]) for (const y of [1.45, 3.1, 4.85]) k.put(new TorusGeometry(0.07, 0.026, 5, 9), '#8a6a3a', { at: [x, y, -0.33], turn: [0.6, 0.5, 0], ghost: true })
  // the board
  k.box([0, (y0 + y1) / 2, -0.22], [x1 - x0 + 0.24, y1 - y0 + 0.24, 0.06], '#6d4327', { of: 'wood' })
  k.box([0, (y0 + y1) / 2, -0.16], [x1 - x0, y1 - y0, 0.06], '#e4d8bd', { of: 'plaster', cell: 0.24 })
  for (const x of [-1.4, 0, 1.4]) gooseneck(k, x, y1 + 0.2, -0.18, 6)
  bulbs(k, [-2.3, 5.4, -0.3], [2.3, 5.4, -0.3], 0.3, 13, { power: 0.3 })
  // bricks, sand, sacks, a saw horse
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) k.box([1.2 + i * 0.235 + row * 0.118, 0.34 + row * 0.115, 0.42 + (row % 2) * 0.02], [0.225, 0.107, 0.2], ['#a2503a', '#93472f', '#b05c42'][Math.floor(rnd() * 3)], { cell: 9 })
  k.put(new SphereGeometry(0.62, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#b8986a', { at: [-1.5, 0.26, 0.35], scale: [1.15, 0.62, 0.72], of: 'plaster' })
  k.box([-1.32, 0.86, 0.36], [0.03, 0.95, 0.03], '#7a4f2f', { of: 'wood', turn: [0.2, 0, -0.34], cell: 9 })
  for (const [x, y, z] of [[-0.2, 0.38, 0.2], [0.24, 0.38, 0.12], [0.02, 0.58, 0.16]]) k.put(new SphereGeometry(0.22, 12, 8), '#b9b2a2', { at: [x, y, z], scale: [1.15, 0.5, 0.75], of: 'cloth' })
}

export const shops = [mezvo, spacegrow, dispatch, websites, market, house, plot]

/** The painted names over the doors. */
export const signs: { stop: number; text: string; at: Point; size: [number, number]; ink: string; shade: string; glow?: number }[] = [
  { stop: 0, text: 'Chai', at: [-5.3, 0.87, 1.2], size: [1.5, 0.4], ink: '#ffdf9a', shade: '#3c0d0a', glow: 1 },
  { stop: 4, text: 'Vada Pav', at: [-5.5, 0.87, 1.2], size: [1.5, 0.4], ink: '#ffdf9a', shade: '#0c2438', glow: 1 },
  { stop: 0, text: 'Mezvo Bags', at: [0, 2.86, 0.166], size: [3.9, 0.52], ink: '#f6e3b4', shade: '#5c0f16' },
  { stop: 1, text: 'SpaceGrow Media', at: [0, 2.91, 0.176], size: [3.9, 0.48], ink: '#f3ead2', shade: '#14173b' },
  { stop: 2, text: 'Dispatch Desk', at: [-0.55, 2.935, 0.216], size: [3.2, 0.46], ink: '#f5ecd6', shade: '#123b3a' },
  { stop: 3, text: 'Website Mall', at: [0, 3.14, 1.503], size: [5.0, 0.42], ink: '#4a1418', shade: '#c9a676', glow: 0.2 },
  { stop: 4, text: 'Stall Market', at: [0, 3.655, 0.156], size: [3.4, 0.48], ink: '#f5ecd6', shade: '#123b3a' },
]
