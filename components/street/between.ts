/** What stands between the shops, to the left of each: x runs from about -10 to -2.7. */
import { ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, PlaneGeometry, Shape, SphereGeometry, TorusGeometry } from 'three'
import { random, type Kit, type Point } from '../scene/kit.ts'
import { bulbs, crown, LAMP, palm, plant, rod, tube } from '../scene/parts.ts'

const FLOOR = 0.2

const wheel = (k: Kit, x: number, y: number, z: number, r: number, spokes = 8, rim = '#2a211c') => {
  k.put(new TorusGeometry(r, r * 0.09, 6, 22), rim, { at: [x, y, z], of: 'wood' })
  for (let i = 0; i < spokes; i++) rod(k, [x, y, z], [x + Math.cos((i * 6.2832) / spokes) * r, y + Math.sin((i * 6.2832) / spokes) * r, z], r * 0.035, '#6b4630', { of: 'wood' })
  k.put(tube(r * 0.16, 0.09, 10), rim, { at: [x, y, z], turn: [Math.PI / 2, 0, 0], of: 'metal' })
}

/** A street cart on four wheels with a tin roof. */
function cart(k: Kit, x: number, z: number, body: string, stripe: string, roof: string) {
  k.box([x, 0.86, z], [1.9, 0.62, 0.86], body, { of: 'wood' })
  k.box([x, 0.86, z + 0.436], [1.78, 0.44, 0.012], stripe, { of: 'wood', faces: 'f', cell: 0.3 })
  k.box([x, 1.2, z], [2.06, 0.06, 1.0], '#a9aeb2', { of: 'metal' })
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    wheel(k, x + s * 0.62, FLOOR + 0.27, z + d * 0.4, 0.27)
    rod(k, [x + s * 0.96, 1.2, z + d * 0.4], [x + s * 0.96, 2.5, z + d * 0.4], 0.022, '#7b7f84')
  }
  k.box([x, 2.56, z], [2.3, 0.05, 1.3], roof, { of: 'tiles', turn: [0.1, 0, 0], cell: 0.3 })
  rod(k, [x - 1.0, 0.95, z - 0.3], [x - 1.45, 0.98, z - 0.3], 0.03, '#6b4630', { of: 'wood' })
  rod(k, [x - 1.0, 0.95, z + 0.3], [x - 1.45, 0.98, z + 0.3], 0.03, '#6b4630', { of: 'wood' })
  k.put(new SphereGeometry(0.06, 10, 8), '#ffdca6', { at: [x + 0.2, 2.24, z + 0.16], of: 'glow', ghost: true })
  rod(k, [x + 0.2, 2.5, z + 0.16], [x + 0.2, 2.3, z + 0.16], 0.008, '#1b1c20')
  k.lamp({ at: [x + 0.2, 2.16, z + 0.16], color: LAMP, power: 13, r: 0.07 })
}

const stool = (k: Kit, x: number, z: number, ink: string) => {
  k.put(tube(0.17, 0.04, 14), ink, { at: [x, FLOOR + 0.46, z] })
  for (let i = 0; i < 4; i++) rod(k, [x + Math.cos(i * 1.571 + 0.78) * 0.12, FLOOR + 0.45, z + Math.sin(i * 1.571 + 0.78) * 0.12], [x + Math.cos(i * 1.571 + 0.78) * 0.17, FLOOR, z + Math.sin(i * 1.571 + 0.78) * 0.17], 0.013, '#7b7f84')
}

function chai(k: Kit) {
  const [x, z] = [-5.3, 0.75]
  cart(k, x, z, '#2f6f78', '#d9a441', '#8f5a45')
  // stove and kettle, glasses, biscuit jars
  k.box([x - 0.42, 1.3, z - 0.05], [0.5, 0.14, 0.46], '#2b2c31', { of: 'metal' })
  k.put(tube(0.1, 0.03, 10), '#ff9a3d', { at: [x - 0.42, 1.385, z - 0.05], of: 'glow', ghost: true })
  k.put(new SphereGeometry(0.17, 14, 10), '#b9bcc0', { at: [x - 0.42, 1.54, z - 0.05], scale: [1, 0.82, 1], of: 'metal' })
  k.put(tube(0.07, 0.05, 10), '#b9bcc0', { at: [x - 0.42, 1.69, z - 0.05], of: 'metal' })
  rod(k, [x - 0.3, 1.52, z - 0.05], [x - 0.14, 1.66, z - 0.05], 0.022, '#b9bcc0', { top: 0.013 })
  k.put(new TorusGeometry(0.13, 0.013, 5, 12, Math.PI), '#2b2c31', { at: [x - 0.42, 1.66, z - 0.05] })
  for (let i = 0; i < 9; i++) k.put(tube(0.032, 0.085, 8, 0.038), '#b5743a', { at: [x + 0.02 + (i % 5) * 0.09, 1.275, z + 0.28 - Math.floor(i / 5) * 0.1], ghost: true })
  for (let i = 0; i < 3; i++) {
    k.put(tube(0.09, 0.24, 12), ['#c79a52', '#a8683a', '#d9b26a'][i], { at: [x + 0.2 + i * 0.24, 1.35, z - 0.2] })
    k.put(tube(0.095, 0.03, 12), '#a5322f', { at: [x + 0.2 + i * 0.24, 1.485, z - 0.2] })
  }
  stool(k, x + 1.55, z + 0.35, '#b03a34')
  stool(k, x + 1.95, z - 0.1, '#2f6f8f')
  k.box([x - 2.4, FLOOR + 0.44, 0.35], [1.5, 0.06, 0.36], '#7a4f2f', { of: 'wood' })
  for (const s of [-1, 1]) k.box([x - 2.4 + s * 0.6, FLOOR + 0.21, 0.35], [0.07, 0.42, 0.32], '#7a4f2f', { of: 'wood', cell: 0.5 })
  palm(k, [-3.6, 0.2, -3.4], 6.9, 1)
  crown(k, [-8.8, 1.7, -2.6], [1.6, 1.05, 0.9], 190, ['#22372a', '#3f6640', '#4f7a49', '#35573a'], 2)
}

/** A flame tree with a round seat. */
function gulmohar(k: Kit) {
  const [x, z] = [-5.9, 0.35]
  k.put(tube(0.72, 0.42, 22, 0.7), '#9a8a76', { at: [x, FLOOR + 0.21, z], of: 'plaster' })
  k.put(tube(0.8, 0.07, 22), '#b0a189', { at: [x, FLOOR + 0.45, z], of: 'paving' })
  rod(k, [x, 0.5, z], [x + 0.12, 1.55, z], 0.17, '#5b4a40', { of: 'wood', round: 9, top: 0.13, ghost: false })
  for (const [dx, dy, dz] of [[-0.85, 2.55, 0.1], [0.95, 2.6, 0.0], [0.1, 2.75, -0.45], [0.2, 2.6, 0.5]]) rod(k, [x + 0.12, 1.5, z], [x + dx, dy, z + dz], 0.1, '#5b4a40', { of: 'wood', round: 7, top: 0.045, ghost: false })
  const inks = ['#26362a', '#4d7a45', '#c8442e', '#d9572f', '#3f6640', '#b83a2c']
  crown(k, [x - 0.85, 2.85, z + 0.05], [1.05, 0.52, 0.85], 230, inks, 5)
  crown(k, [x + 0.95, 2.95, z], [1.1, 0.55, 0.85], 240, inks, 6)
  crown(k, [x + 0.1, 3.2, z - 0.3], [1.0, 0.5, 0.8], 200, inks, 7)
  const rnd = random(19)
  for (let i = 0; i < 26; i++) k.box([x + (rnd() - 0.5) * 3.4, FLOOR + 0.008, z + (rnd() - 0.35) * 2.2], [0.07, 0.012, 0.05], '#c8442e', { faces: 't', cell: 9, ghost: true, turn: [0, rnd() * 3, 0] })
  palm(k, [-3.5, 0.2, -4.2], 7.4, 3)
}

/** A small shrine with a bell, lamps and marigolds. The bell itself swings, so it is in moving.ts. */
function temple(k: Kit) {
  const [x, z] = [-5.6, -0.1]
  const [wall, trim, gold] = ['#d8c3a0', '#b5533a', '#c9963f']
  k.box([x, FLOOR + 0.1, z], [2.5, 0.2, 1.9], '#8f8375', { of: 'plaster' })
  k.box([x, FLOOR + 0.28, z - 0.05], [2.16, 0.17, 1.6], '#a59b8c', { of: 'plaster' })
  k.box([x, 1.35, z - 0.62], [1.7, 1.75, 0.2], wall, { of: 'plaster' })
  for (const s of [-1, 1]) for (const d of [-0.62, 0.56]) {
    k.put(tube(0.085, 1.5, 12, 0.075), wall, { at: [x + s * 0.8, 1.36, z + d], of: 'plaster' })
    for (const y of [0.64, 2.08]) k.box([x + s * 0.8, y, z + d], [0.25, 0.1, 0.25], trim, { of: 'plaster', cell: 0.4 })
  }
  k.box([x, 2.2, z - 0.03], [2.1, 0.13, 1.55], trim, { of: 'plaster' })
  k.box([x, 2.32, z - 0.03], [1.86, 0.11, 1.35], wall, { of: 'plaster' })
  for (let i = 0; i < 8; i++) k.put(new CylinderGeometry(0.62 - i * 0.068 - i * i * 0.0012, 0.7 - i * 0.068 - i * i * 0.0012, 0.15, 10), i % 2 ? wall : trim, { at: [x, 2.45 + i * 0.15, z - 0.05], of: 'plaster' })
  k.put(new SphereGeometry(0.12, 12, 8), gold, { at: [x, 3.68, z - 0.05], scale: [1.2, 0.7, 1.2], of: 'metal' })
  k.put(new ConeGeometry(0.05, 0.24, 8), gold, { at: [x, 3.86, z - 0.05], of: 'metal' })
  rod(k, [x + 0.12, 3.6, z - 0.05], [x + 0.12, 4.45, z - 0.05], 0.014, '#6b4630', { of: 'wood' })
  k.put(new CircleTriangle(), '#d9622b', { at: [x + 0.13, 4.2, z - 0.05], of: 'cloth', ghost: true })
  // the niche, with lamps and flowers
  k.box([x, 1.24, z - 0.5], [0.72, 1.0, 0.05], '#7a2f26', { of: 'plaster' })
  k.put(new CylinderGeometry(0.36, 0.36, 0.05, 18, 1, false, Math.PI / 2, Math.PI), '#7a2f26', { at: [x, 1.74, z - 0.5], turn: [Math.PI / 2, 0, 0], of: 'plaster' })
  k.put(tube(0.16, 0.34, 14, 0.09), gold, { at: [x, 1.0, z - 0.38], of: 'metal' })
  k.put(new SphereGeometry(0.12, 12, 9), gold, { at: [x, 1.26, z - 0.38], of: 'metal' })
  k.box([x, 0.74, z - 0.32], [0.9, 0.2, 0.36], '#a59b8c', { of: 'plaster' })
  for (const s of [-0.62, -0.42, 0.42, 0.62]) {
    k.put(tube(0.05, 0.035, 9, 0.065), '#a5532f', { at: [x + s, FLOOR + 0.385, z + 0.5] })
    k.put(new SphereGeometry(0.022, 7, 6), '#ffc069', { at: [x + s, FLOOR + 0.43, z + 0.5], scale: [1, 1.7, 1], of: 'glow', ghost: true })
  }
  k.lamp({ at: [x, 1.7, z - 0.1], color: '#ffa552', power: 7, r: 0.06 })
  k.lamp({ at: [x, 0.72, z + 0.52], color: '#ff9d45', power: 1.6, r: 0.4 })
  // marigold strings
  const strand = (a: Point, b: Point, sag: number, n: number) => {
    for (let i = 0; i <= n; i++) { const t = i / n; k.put(new IcosahedronGeometry(0.045), i % 3 ? '#e08a24' : '#e6b83a', { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], ghost: true }) }
  }
  for (let i = 0; i < 3; i++) strand([x - 0.8 + i * 0.533, 2.12, z + 0.66], [x - 0.8 + (i + 1) * 0.533, 2.12, z + 0.66], 0.2, 9)
  for (const s of [-1, 1]) strand([x + s * 0.8, 2.12, z + 0.66], [x + s * 0.8, 1.35, z + 0.66], 0, 11)
  plant(k, [x - 1.5, FLOOR, z + 0.5], 1.2, { seed: 12, leaf: '#4d7d44' })
  plant(k, [x + 1.5, FLOOR, z + 0.5], 1.1, { seed: 13, leaf: '#5f8c4a', bloom: '#e08a24' })
  palm(k, [-3.7, 0.2, -3.9], 6.6, 6)
}

class CircleTriangle extends PlaneGeometry {
  constructor() {
    super(0.62, 0.42)
    this.translate(0.31, 0, 0)
    const p = this.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0.5) p.setY(i, p.getY(i) * 0.08)
  }
}

/** The outline of a car seen from the side, given real width. */
const cut = (points: [number, number][], wide: number, soft = 0.05) => {
  const g = new ExtrudeGeometry(new Shape().setFromPoints(points.map(([x, y]) => ({ x, y })) as never), { depth: wide - soft * 2, bevelEnabled: true, bevelSize: soft, bevelThickness: soft, bevelSegments: 2, steps: 3 })
  return g.translate(0, 0, -(wide - soft * 2) / 2)
}

/** A black and yellow Padmini, parked at the kerb. */
function taxi(k: Kit) {
  k.inside({ at: [-5.35, 0, 3.75], scale: 0.94 }, () => {
    const [black, yellow] = ['#24262b', '#e0a51c']
    k.put(cut([[-1.95, 0.34], [-1.98, 0.78], [-1.86, 0.9], [-1.0, 0.95], [1.06, 0.95], [1.88, 0.86], [1.98, 0.74], [1.98, 0.34]], 1.52), black, { of: 'metal' })
    k.put(cut([[-1.02, 0.94], [-0.58, 1.44], [0.64, 1.44], [1.1, 0.94]], 1.3, 0.04), yellow, { of: 'metal' })
    for (const [a, b] of [[-0.72, -0.02], [0.06, 0.72]]) k.put(cut([[a - (a < -0.5 ? 0.12 : 0), 1.0], [a + (a < -0.5 ? 0.16 : 0), 1.36], [b - (b > 0.5 ? 0.16 : 0), 1.36], [b + (b > 0.5 ? 0.14 : 0), 1.0]], 1.33, 0.01), '#39424f', { of: 'metal' })
    k.box([0.03, 1.47, 0], [1.28, 0.075, 1.26], yellow, { of: 'metal', cell: 0.3 })
    k.box([0, 0.72, 0.772], [3.7, 0.05, 0.02], '#b9bcc2', { of: 'metal', cell: 0.6, faces: 'ft' })
    for (const x of [-0.62, 0.42]) k.box([x, 0.83, 0.775], [0.14, 0.025, 0.02], '#b9bcc2', { of: 'metal', cell: 9 })
    for (const x of [-1.24, 1.24]) {
      k.put(tube(0.33, 0.12, 20), '#101114', { at: [x, 0.33, 0.7], turn: [Math.PI / 2, 0, 0] })
      k.put(tube(0.19, 0.13, 16), '#b9bcc2', { at: [x, 0.33, 0.702], turn: [Math.PI / 2, 0, 0], of: 'metal' })
      k.put(tube(0.33, 0.12, 14), '#101114', { at: [x, 0.33, -0.7], turn: [Math.PI / 2, 0, 0] })
    }
    k.box([2.0, 0.46, 0], [0.09, 0.1, 1.5], '#b9bcc2', { of: 'metal', cell: 0.4 })
    k.box([-2.0, 0.46, 0], [0.09, 0.1, 1.5], '#b9bcc2', { of: 'metal', cell: 0.4 })
    k.box([-1.985, 0.72, 0.6], [0.03, 0.12, 0.16], '#d2402b', { of: 'glow', cell: 9 })
    k.put(new SphereGeometry(0.09, 10, 8), '#ffe2ad', { at: [1.97, 0.72, 0.56], of: 'glow', ghost: true })
    k.box([0.03, 1.57, 0], [0.42, 0.13, 0.16], '#ffcf7a', { of: 'glow', cell: 9 })
    k.lamp({ at: [2.5, 0.6, 0.5], color: '#ffd9a0', power: 3.5, r: 0.1 })
    k.lamp({ at: [0.4, 3.6, 2.4], color: LAMP, power: 13, r: 0.3 })
  })
  crown(k, [-6.6, 1.75, -2.7], [1.9, 1.1, 0.9], 230, ['#22372a', '#3f6640', '#4f7a49', '#35573a'], 8)
  palm(k, [-4.3, 0.2, -4.3], 7.3, 9)
}

function vadaPav(k: Kit) {
  const [x, z] = [-5.5, 0.75]
  cart(k, x, z, '#b23a2c', '#e2b23f', '#5d6c74')
  // the pan with vadas, and a glass box of pavs
  k.put(tube(0.2, 0.1, 18, 0.3), '#2b2c31', { at: [x - 0.42, 1.31, z], of: 'metal' })
  k.put(tube(0.27, 0.02, 18), '#c98f3c', { at: [x - 0.42, 1.352, z] })
  const rnd = random(61)
  for (let i = 0; i < 9; i++) k.put(new SphereGeometry(0.062, 9, 7), '#c07f32', { at: [x - 0.42 + (rnd() - 0.5) * 0.36, 1.38, z + (rnd() - 0.5) * 0.34], ghost: true })
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) k.put(new SphereGeometry(0.075, 10, 7), '#d9a863', { at: [x + 0.18 + i * 0.13, 1.28 + row * 0.085, z - 0.14], scale: [1, 0.72, 1.1], ghost: true })
  for (const s of [0, 1]) rod(k, [x + 0.1 + s * 0.82, 1.22, z + 0.06], [x + 0.1 + s * 0.82, 1.62, z + 0.06], 0.012, '#c9b37a')
  k.box([x + 0.51, 1.63, z - 0.12], [0.88, 0.025, 0.4], '#c9b37a', { of: 'metal' })
  for (const [i, ink] of [['0', '#4d7a3c'], ['1', '#a5322f'], ['2', '#c98a2e']]) k.put(tube(0.07, 0.1, 10, 0.08), ink, { at: [x + 0.06 + Number(i) * 0.2, 1.28, z + 0.34], ghost: true })
  stool(k, x + 1.6, z + 0.3, '#e2b23f')
  bulbs(k, [x - 1.1, 2.5, z + 0.64], [x + 1.1, 2.5, z + 0.64], 0.09, 11, { power: 0.25 })
  palm(k, [-4.2, 0.2, -4.0], 6.4, 11)
}

/** Bougainvillea falling over the wall, and a bicycle that leans on it. */
function flowers(k: Kit) {
  const inks = ['#2b3a2c', '#b83a72', '#cf4f86', '#a52f63', '#4d7a45', '#d9689a']
  crown(k, [-7.2, 1.75, -1.15], [1.5, 0.75, 0.62], 330, inks, 14)
  crown(k, [-5.4, 1.5, -1.12], [1.05, 0.62, 0.5], 240, inks, 15)
  crown(k, [-8.6, 1.45, -1.12], [0.8, 0.6, 0.5], 170, inks, 16)
  const rnd = random(23)
  for (let i = 0; i < 34; i++) k.box([-6.6 + (rnd() - 0.5) * 4.4, FLOOR + 0.008, -0.55 + rnd() * 1.6], [0.06, 0.012, 0.05], inks[1 + (i % 3)], { faces: 't', cell: 9, ghost: true, turn: [0, rnd() * 3, 0] })
  k.inside({ at: [-4.55, FLOOR, -0.62], turn: [-0.16, 0, 0] }, () => {
    const ink = '#2f6f8f'
    for (const x of [-0.55, 0.55]) {
      k.put(new TorusGeometry(0.34, 0.022, 6, 26), '#1b1c20', { at: [x, 0.36, 0] })
      for (let i = 0; i < 10; i++) rod(k, [x, 0.36, 0], [x + Math.cos(i * 0.628) * 0.33, 0.36 + Math.sin(i * 0.628) * 0.33, 0], 0.004, '#aeb2b8', { round: 3 })
      k.put(new TorusGeometry(0.38, 0.018, 4, 14, 1.9), ink, { at: [x, 0.36, 0], turn: [0, 0, 0.7], of: 'metal' })
    }
    for (const [a, b] of [[[-0.55, 0.36], [-0.12, 0.34]], [[-0.12, 0.34], [-0.2, 0.86]], [[-0.55, 0.36], [-0.2, 0.8]], [[-0.2, 0.8], [0.4, 0.86]], [[-0.12, 0.34], [0.4, 0.78]], [[0.55, 0.36], [0.38, 0.98]]]) rod(k, [a[0], a[1], 0], [b[0], b[1], 0], 0.018, ink)
    rod(k, [0.38, 0.98, -0.24], [0.38, 0.98, 0.24], 0.014, '#aeb2b8')
    k.box([-0.21, 0.92, 0], [0.26, 0.06, 0.13], '#2a211c', { cell: 9 })
    k.box([-0.62, 0.78, 0], [0.42, 0.03, 0.18], '#aeb2b8', { of: 'metal', cell: 9 })
    k.put(tube(0.13, 0.2, 12, 0.16), '#a87c4a', { at: [0.62, 0.86, 0], of: 'wood' })
  })
}

/** The red post box. It opens a mail. */
function post(k: Kit) {
  const [x, z] = [-4.3, 0.9]
  const red = '#b3272b'
  k.put(tube(0.29, 0.22, 20), '#1d1e22', { at: [x, FLOOR + 0.11, z] })
  k.put(tube(0.25, 1.1, 22), red, { at: [x, FLOOR + 0.77, z] })
  k.put(tube(0.31, 0.06, 22), red, { at: [x, FLOOR + 1.33, z] })
  k.put(new SphereGeometry(0.29, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2), red, { at: [x, FLOOR + 1.36, z], scale: [1, 0.55, 1] })
  k.box([x, FLOOR + 1.12, z + 0.245], [0.26, 0.045, 0.04], '#0f1013', { cell: 9 })
  k.box([x, FLOOR + 0.8, z + 0.24], [0.24, 0.3, 0.03], '#e9dfca', { cell: 9 })
  for (let i = 0; i < 4; i++) k.box([x, FLOOR + 0.89 - i * 0.055, z + 0.257], [0.16, 0.013, 0.006], '#5b5148', { cell: 9, faces: 'f', ghost: true })
  crown(k, [-7.4, 1.7, -2.4], [2.1, 1.1, 0.9], 250, ['#22372a', '#3f6640', '#4f7a49', '#35573a'], 18)
  palm(k, [-3.7, 0.2, -4.0], 7.2, 20)
}

export const between = [chai, gulmohar, temple, taxi, vadaPav, flowers, post]
