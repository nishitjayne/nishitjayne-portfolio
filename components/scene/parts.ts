/** The words the sets are written in: walls with real openings, shutters, balconies, awnings, lamps, plants. */
import { ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, PlaneGeometry, Quaternion, RingGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { random, type Kit, type Material, type Point } from './kit.ts'

export type Span = [number, number]
type Hole = [left: number, right: number, bottom: number, top: number]

export const LAMP = '#ffb066'
export const WARM = '#ffc78a'

export const tube = (r: number, h: number, round = 8, top = r) => new CylinderGeometry(top, r, h, round, 1)

/** A wall with holes in it. Only the sides you can see are made: the front, and the depth of every opening. */
export function wall(k: Kit, x: Span, y: Span, z: number, color: string, o: { holes?: Hole[]; deep?: number; of?: Material; ends?: string; cell?: number } = {}) {
  const { holes = [], deep = 0.24, of = 'plaster', ends = '', cell } = o
  const cuts = (a: number, b: number, at: number[]) => [...new Set([a, b, ...at.filter((v) => v > a && v < b)])].sort((p, q) => p - q)
  const xs = cuts(...x, holes.flatMap((h) => [h[0], h[1]]))
  const ys = cuts(...y, holes.flatMap((h) => [h[2], h[3]]))
  const open = (i: number, j: number) => {
    const [cx, cy] = [(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2]
    return holes.some((h) => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])
  }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    if (open(i, j)) continue
    const side = (name: string, end: boolean, next: () => boolean) => ((end ? ends.includes(name) : next()) ? name : '')
    const faces = 'f' + side('l', i === 0, () => open(i - 1, j)) + side('r', i === xs.length - 2, () => open(i + 1, j)) + side('b', j === 0, () => open(i, j - 1)) + side('t', j === ys.length - 2, () => open(i, j + 1))
    k.box([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, z - deep / 2], [xs[i + 1] - xs[i], ys[j + 1] - ys[j], deep], color, { of, faces, cell })
  }
}

/** The inside of a shop: floor, ceiling and three walls, seen from the street. */
export function room(k: Kit, x: Span, y: Span, z: Span, c: { floor: string; walls: string; ceiling: string; of?: Material }) {
  const [mx, my, mz] = [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]
  const [w, h, d] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]]
  k.box([mx, y[0] - 0.05, mz], [w, 0.1, d], c.floor, { faces: 't', of: c.of ?? 'paving' })
  k.box([mx, y[1] + 0.05, mz], [w, 0.1, d], c.ceiling, { faces: 'b' })
  // plain, not plaster: plaster has rain marks, and it never rained in here
  k.box([mx, my, z[0] - 0.05], [w, h, 0.1], c.walls, { faces: 'f' })
  k.box([x[0] - 0.05, my, mz], [0.1, h, d], c.walls, { faces: 'r' })
  k.box([x[1] + 0.05, my, mz], [0.1, h, d], c.walls, { faces: 'l' })
}

/** Four bars round an opening. */
export function frame(k: Kit, [l, r, b, t]: Hole, z: number, color: string, { bar = 0.07, deep = 0.08, of = 'wood' as Material, sill = false } = {}) {
  const box = (at: Point, size: Point) => k.box(at, size, color, { of, cell: 1 })
  box([(l + r) / 2, t + bar / 2, z + deep / 2], [r - l + bar * 2, bar, deep])
  box([(l + r) / 2, b - bar / 2, z + (sill ? deep : deep / 2)], [r - l + bar * (sill ? 4 : 2), bar, sill ? deep * 2 : deep])
  box([l - bar / 2, (b + t) / 2, z + deep / 2], [bar, t - b, deep])
  box([r + bar / 2, (b + t) / 2, z + deep / 2], [bar, t - b, deep])
}

/** A lit window: curtains, and panes with bars in front. */
export function pane(k: Kit, [l, r, b, t]: Hole, z: number, light: string, { bars = [1, 2] as [number, number], ink = '#e9dfca', curtain = '' } = {}) {
  const [w, h, x, y] = [r - l, t - b, (l + r) / 2, (b + t) / 2]
  k.box([x, y, z], [w, h, 0.02], light, { of: 'glow', faces: 'f', cell: 9, fall: 0.42 })
  if (curtain) for (const s of [-1, 1]) k.box([x + s * w * 0.36, y, z + 0.02], [w * 0.28, h, 0.02], curtain, { of: 'glow', faces: 'f', cell: 9, ghost: true, fall: 0.5 })
  for (let i = 1; i <= bars[0]; i++) k.box([l + (w * i) / (bars[0] + 1), y, z + 0.04], [0.035, h, 0.04], ink, { cell: 9, faces: 'flr' })
  for (let i = 1; i <= bars[1]; i++) k.box([x, b + (h * i) / (bars[1] + 1), z + 0.04], [w, 0.035, 0.04], ink, { cell: 9, faces: 'ftb' })
}

/** One leaf of a louvred shutter, hinged at `x`, swung open by `turn`. */
export function louvre(k: Kit, x: number, y: Span, w: number, z: number, color: string, turn: number) {
  const h = y[1] - y[0]
  k.inside({ at: [x, (y[0] + y[1]) / 2, z], turn: [0, turn, 0] }, () => {
    const s = Math.sign(w)
    const W = Math.abs(w)
    k.box([w / 2, 0, 0], [W, h, 0.012], color, { of: 'wood', cell: 0.6, faces: 'fk' })
    for (const e of [0.03, W - 0.03]) k.box([s * e, 0, 0.012], [0.06, h, 0.045], color, { of: 'wood', cell: 0.8, faces: 'flr' })
    for (const e of [-1, 0, 1]) k.box([w / 2, e * (h / 2 - 0.03), 0.012], [W, 0.06, 0.045], color, { of: 'wood', cell: 0.8, faces: 'ftb' })
    const slats = Math.round(h / 0.085)
    for (let i = 1; i < slats; i++) k.box([w / 2, -h / 2 + (h * i) / slats, 0.018], [W - 0.12, 0.05, 0.012], color, { of: 'wood', cell: 9, faces: 'ft', ghost: true, turn: [-0.6, 0, 0] })
  })
}

/** A railing from `x[0]` to `x[1]`, with turned posts. */
export function rail(k: Kit, x: Span, y: number, z: number, h: number, color: string, { every = 0.16, thick = 0.045, of = 'wood' as Material } = {}) {
  const [mx, w] = [(x[0] + x[1]) / 2, x[1] - x[0]]
  k.box([mx, y + h, z], [w + 0.06, 0.06, 0.09], color, { of, cell: 0.5 })
  k.box([mx, y + 0.09, z], [w, 0.045, 0.06], color, { of, cell: 0.5 })
  const n = Math.round(w / every)
  for (let i = 0; i <= n; i++) {
    const at = x[0] + (w * i) / n
    k.box([at, y + h / 2, z], [thick, h, thick], color, { of, cell: 9, faces: 'flr' })
    k.box([at, y + h * 0.42, z], [thick * 1.7, h * 0.2, thick * 1.7], color, { of, cell: 9 })
  }
}

/** Mouldings that step out one above the other. */
export function cornice(k: Kit, x: Span, y: number, z: number, color: string, steps: [out: number, high: number][], of: Material = 'plaster') {
  for (const [out, high] of steps) {
    k.box([(x[0] + x[1]) / 2, y + high / 2, z + out / 2 - 0.05], [x[1] - x[0] + out * 2, high, out + 0.1], color, { of, cell: 0.4 })
    y += high
  }
  return y
}

/** A striped cloth awning with a scalloped edge. */
export function awning(k: Kit, x: Span, y: number, z: number, colors: string[], { out = 1.05, drop = 0.42, stripe = 0.3, edge = 0.2 } = {}) {
  const w = x[1] - x[0]
  const n = Math.round(w / stripe)
  const long = Math.hypot(out, drop)
  const tilt = Math.atan2(drop, out)
  const scallop = new CylinderGeometry(w / n / 2, w / n / 2, 0.015, 10, 1, false, Math.PI / 2, Math.PI)
  for (let i = 0; i < n; i++) {
    const [at, color] = [x[0] + (w * (i + 0.5)) / n, colors[i % colors.length]]
    k.box([at, y - drop / 2, z + out / 2], [w / n, 0.014, long], color, { of: 'cloth', faces: 'tb', turn: [tilt, 0, 0], cell: 0.35 })
    k.box([at, y - drop - edge / 4, z + out], [w / n, edge / 2, 0.015], color, { of: 'cloth', faces: 'fk', cell: 1, ghost: true })
    k.put(scallop, color, { at: [at, y - drop - edge / 2, z + out], turn: [Math.PI / 2, 0, 0], of: 'cloth', ghost: true })
  }
  for (const s of x) k.put(tube(0.016, long, 6), '#3a3a3e', { at: [s, y - drop - 0.05, z + out / 2], turn: [Math.PI / 2 + tilt * 0.4, 0, 0], of: 'metal' })
}

/** A lamp on a bent arm over a sign. */
export function gooseneck(k: Kit, x: number, y: number, z: number, power = 2.6, color = LAMP) {
  k.put(new TorusGeometry(0.16, 0.014, 5, 10, Math.PI), '#26282d', { at: [x, y, z + 0.16], turn: [0, Math.PI / 2, 0], of: 'metal', ghost: true })
  k.put(new ConeGeometry(0.11, 0.12, 12, 1, true), '#26282d', { at: [x, y - 0.03, z + 0.32], of: 'metal' })
  k.put(new SphereGeometry(0.05, 8, 6), '#ffd9a0', { at: [x, y - 0.09, z + 0.32], of: 'glow', ghost: true })
  k.lamp({ at: [x, y - 0.17, z + 0.32], color, power, r: 0.05 })
}

/** The old cast iron street lamp. */
export function lampPost(k: Kit, x: number, z: number, power = 26) {
  const iron = '#2a2b30'
  k.inside({ at: [x, 0.2, z] }, () => {
    k.put(tube(0.15, 0.2, 8, 0.12), iron, { at: [0, 0.1, 0], of: 'metal' })
    k.put(tube(0.1, 0.5, 8, 0.07), iron, { at: [0, 0.45, 0], of: 'metal' })
    k.put(tube(0.05, 2.9, 8, 0.038), iron, { at: [0, 2.1, 0], of: 'metal' })
    for (const y of [0.72, 3.0, 3.42]) k.put(new TorusGeometry(0.06, 0.022, 6, 10), iron, { at: [0, y, 0], turn: [Math.PI / 2, 0, 0], of: 'metal', ghost: true })
    k.box([0, 3.12, 0], [0.62, 0.03, 0.03], iron, { of: 'metal', cell: 9 })
    k.put(tube(0.11, 0.06, 6, 0.15), iron, { at: [0, 3.52, 0], of: 'metal', ghost: true })
    k.put(tube(0.12, 0.34, 6, 0.17), '#ffcf8f', { at: [0, 3.72, 0], of: 'glow', ghost: true })
    for (let i = 0; i < 6; i++) k.put(tube(0.01, 0.35, 4), iron, { at: [Math.sin((i * Math.PI) / 3) * 0.148, 3.72, Math.cos((i * Math.PI) / 3) * 0.148], turn: [0, 0, 0], of: 'metal', ghost: true })
    k.put(new ConeGeometry(0.24, 0.2, 6), iron, { at: [0, 3.99, 0], of: 'metal' })
    k.put(new SphereGeometry(0.035, 6, 5), iron, { at: [0, 4.12, 0], of: 'metal', ghost: true })
    k.lamp({ at: [0, 3.68, 0], color: LAMP, power, r: 0.1 })
  })
}

/** A string of warm bulbs that hangs between two hooks. */
export function bulbs(k: Kit, a: Point, b: Point, sag: number, n: number, { color = '#ffcf8a', power = 0.22, size = 0.035 } = {}) {
  let last: Point | undefined
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const at = [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * t - (c === 1 ? sag * 4 * t * (1 - t) : 0)) as Point
    if (last) rod(k, last, at, 0.007, '#1b1c20')
    if (i && i < n) {
      k.put(new SphereGeometry(size, 7, 5), color, { at: [at[0], at[1] - size * 1.3, at[2]], of: 'glow', ghost: true })
      if (power) k.lamp({ at: [at[0], at[1] - size * 1.3, at[2]], color, power, r: size })
    }
    last = at
  }
}

/** A thin straight bar between two points: wires, pipes, legs, ropes. */
export function rod(k: Kit, a: Point, b: Point, r: number, color: string, { of = 'metal' as Material, round = 5, ghost = true, top = r } = {}) {
  const way = new Vector3(...b).sub(new Vector3(...a))
  const t = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()))
  k.put(tube(r, way.length(), round, top), color, { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], turn: [t.x, t.y, t.z], of, ghost })
}

/** A clay pot with something green in it. */
export function plant(k: Kit, at: Point, size = 1, { pot = '#a5532f', leaf = '#4f7d43', seed = 3, bloom = '' } = {}) {
  const rnd = random(seed * 97 + 5)
  k.inside({ at, scale: size }, () => {
    k.put(tube(0.1, 0.2, 10, 0.14), pot, { at: [0, 0.1, 0], of: 'plaster' })
    k.put(tube(0.155, 0.04, 10), pot, { at: [0, 0.21, 0], of: 'plaster', ghost: true })
    const blade = new PlaneGeometry(0.1, 0.36, 1, 2)
    for (let i = 0; i < 16; i++) k.put(blade, leaf, { at: [(rnd() - 0.5) * 0.16, 0.36 + rnd() * 0.16, (rnd() - 0.5) * 0.16], turn: [rnd() * 0.9 - 0.45, rnd() * 6.3, rnd() * 1.4 - 0.7], of: 'leaf', ghost: true })
    if (bloom) for (let i = 0; i < 7; i++) k.put(new IcosahedronGeometry(0.035), bloom, { at: [(rnd() - 0.5) * 0.36, 0.42 + rnd() * 0.24, rnd() * 0.18], ghost: true })
  })
}

/** Part of a round wall. Angles count from the front, clockwise seen from above. */
export function round(k: Kit, x: number, z: number, r: number, [from, to]: Span, y: Span, color: string, o: { of?: Material; cell?: number; top?: number; ghost?: boolean } = {}) {
  const { of = 'plaster', cell = 0.26, top = r, ghost } = o
  const h = y[1] - y[0]
  const bends = Math.max(3, Math.ceil(Math.max(((to - from) * r) / cell, (to - from) * 3.2)))
  k.put(new CylinderGeometry(top, r, h, bends, Math.max(1, Math.round(h / cell)), true, from, to - from), color, { at: [x, (y[0] + y[1]) / 2, z], of, ghost })
}

/** The flat top or underside of a round piece. */
export const disc = (k: Kit, x: number, y: number, z: number, r: number, color: string, { of = 'plaster' as Material, down = false, rings = 3 } = {}) =>
  k.put(new RingGeometry(0.001, r, 24, rings), color, { at: [x, y, z], turn: [down ? Math.PI / 2 : -Math.PI / 2, 0, 0], of })

/** A round-topped opening: fills the corners above the curve and lays a ring of stones round it. */
export function arch(k: Kit, x: number, y: number, r: number, top: number, z: number, color: string, stone: string, { deep = 0.3, of = 'plaster' as Material, stones = 11, ring = 0.16 } = {}) {
  const n = 18
  for (let i = 0; i < n; i++) {
    const at = -r + (2 * r * (i + 0.5)) / n
    const low = y + Math.sqrt(Math.max(0, r * r - at * at)) - 0.02
    k.box([x + at, (low + top) / 2, z - deep / 2], [(2 * r) / n, top - low, deep], color, { of, faces: 'fb', cell: 0.4 })
  }
  for (let i = 0; i < stones; i++) {
    const a = (Math.PI * (i + 0.5)) / stones
    const mid = r + ring / 2 - 0.02
    k.box([x + Math.cos(a) * mid, y + Math.sin(a) * mid, z + 0.02], [((Math.PI * mid) / stones) * 0.96, ring, 0.1], stone, { of, turn: [0, 0, a - Math.PI / 2], cell: 0.3 })
  }
}

/** A coconut palm. */
export function palm(k: Kit, at: Point, h: number, seed: number) {
  const rnd = random(seed * 31 + 7)
  const lean = (rnd() - 0.5) * 1.2
  const bend = (t: number): Point => [at[0] + lean * t * t, at[1] + h * t, at[2]]
  for (let i = 0; i < 9; i++) rod(k, bend(i / 9), bend((i + 1) / 9), 0.15 - i * 0.008, '#5d5148', { of: 'wood', round: 7, top: 0.13 - i * 0.008, ghost: false })
  const [x, y, z] = bend(1)
  for (let i = 0; i < 13; i++) {
    const way = (i / 13) * 6.283 + rnd() * 0.3
    const [long, lift] = [1.9 + rnd() * 0.7, 0.15 + rnd() * 0.75]
    const leaf = new PlaneGeometry(0.62, long, 2, 6)
    const p = leaf.attributes.position
    for (let v = 0; v < p.count; v++) { // the leaf arches over and folds along its rib
      const t = p.getY(v) / long + 0.5
      const across = p.getX(v) * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.7
      const out = long * t * (1 - t * 0.2)
      const up = lift * long * t - long * 0.95 * t * t - Math.abs(across) * 0.5
      p.setXYZ(v, Math.sin(way) * out + Math.cos(way) * across, up, Math.cos(way) * out - Math.sin(way) * across)
    }
    leaf.computeVertexNormals()
    k.put(leaf, i % 3 ? '#3c5f3e' : '#4b6f43', { at: [x, y, z], of: 'leaf', ghost: true })
  }
  for (let i = 0; i < 4; i++) k.put(new SphereGeometry(0.13, 7, 6), '#7a6a35', { at: [x + Math.sin(i * 1.7) * 0.2, y - 0.16, z + Math.cos(i * 1.7) * 0.2], ghost: true })
}

/** A round leafy crown made of many small leaves over a few dark balls. */
export function crown(k: Kit, at: Point, size: Point, leaves: number, inks: string[], seed: number) {
  const rnd = random(seed * 57 + 3)
  k.put(new IcosahedronGeometry(1, 2), inks[0], { at, scale: [size[0] * 0.82, size[1] * 0.8, size[2] * 0.82], of: 'plain' })
  const leaf = new PlaneGeometry(0.23, 0.15)
  for (let i = 0; i < leaves * 1.5; i++) {
    const [u, v] = [rnd() * 6.283, Math.acos(rnd() * 1.5 - 0.5)]
    const r = 0.86 + rnd() * 0.22
    k.put(leaf, inks[1 + Math.floor(rnd() * (inks.length - 1))], { at: [at[0] + Math.sin(v) * Math.cos(u) * size[0] * r, at[1] + Math.cos(v) * size[1] * r, at[2] + Math.sin(v) * Math.sin(u) * size[2] * r], turn: [rnd() * 6, rnd() * 6, rnd() * 6], scale: 0.7 + rnd() * 0.7, of: 'leaf', ghost: true })
  }
}
