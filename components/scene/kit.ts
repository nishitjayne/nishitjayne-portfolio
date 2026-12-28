/**
 * The building kit. Every set is put together from boxes and simple shapes in plain code, with no pictures or models to
 * download. It runs in the browser to draw a set, and in Node to work out how light falls on it (scripts/bake.ts).
 */
import { BufferAttribute, BufferGeometry, Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three'

export type Point = [number, number, number]

/** What something is made of. The shader draws the grain of each. */
export const MADE_OF = ['plain', 'plaster', 'paving', 'wood', 'tiles', 'metal', 'glow', 'leaf', 'city', 'cloth', 'fur', 'lacquer', 'glass', 'chrome'] as const
export type Material = (typeof MADE_OF)[number]

/** A lamp for the light calculation: a ball of light, or a flat panel shining towards `across` x `up`. */
export type Lamp = { at: Point; color: string; power: number; r?: number; across?: Point; up?: Point }

export type Placed = { at?: Point; turn?: Point; scale?: number | Point }
type Look = Placed & { of?: Material; cell?: number; faces?: string; ghost?: boolean; /** how bright the lower edge is, next to the upper one */ fall?: number }

export const place = ({ at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }: Placed) =>
  new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale))

/** The same random numbers on every visit, so nothing ever moves house. */
export const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

// each side of a box: where it starts, the two ways it runs, and which way it looks (in halves of the box)
const SIDES: Record<string, [Point, Point, Point, Point]> = {
  f: [[-1, -1, 1], [2, 0, 0], [0, 2, 0], [0, 0, 1]],
  k: [[1, -1, -1], [-2, 0, 0], [0, 2, 0], [0, 0, -1]],
  l: [[-1, -1, -1], [0, 0, 2], [0, 2, 0], [-1, 0, 0]],
  r: [[1, -1, 1], [0, 0, -2], [0, 2, 0], [1, 0, 0]],
  t: [[-1, 1, 1], [2, 0, 0], [0, 0, -2], [0, 1, 0]],
  b: [[-1, -1, -1], [2, 0, 0], [0, 0, 2], [0, -1, 0]],
}

export class Kit {
  at: number[] = []
  face: number[] = []
  tint: number[] = []
  index: number[] = []
  /** Only the light calculation asks for `solid`. For a visitor it would double the wait. */
  static stops = false
  /** what stops light: triangles, nine numbers each, and the colour they pass on */
  solid: number[] = []
  shade: number[] = []
  lamps: Lamp[] = []
  /** where in the list of corners the parts of something that moves begin */
  marks: number[] = []
  readonly placed: Placed
  readonly where: Matrix4
  private here = new Matrix4()
  private rnd = random(11)

  constructor(placed: Placed = {}) {
    this.placed = placed
    this.where = place(placed)
  }

  /** Everything added inside `build` is placed relative to this spot. */
  inside(placed: Placed, build: () => void) {
    const [before, first] = [this.here, this.index.length]
    this.here = before.clone().multiply(place(placed))
    build()
    // a mirror turns every triangle inside out
    if (Array.isArray(placed.scale) && placed.scale.reduce((a, b) => a * b) < 0) for (let i = first; i < this.index.length; i += 3) [this.index[i], this.index[i + 1]] = [this.index[i + 1], this.index[i]]
    this.here = before
    return this
  }

  private ink(color: string, of: Material) {
    const c = new Color(color)
    // stored the way screens store colour, so the darks keep their steps; no two pieces are painted quite alike
    const out = c.clone().convertLinearToSRGB()
    const v = of === 'glow' || of === 'lacquer' ? 1 : 0.975 + this.rnd() * 0.05
    return { rgb: [out.r * v, out.g * v, out.b * v, MADE_OF.indexOf(of) / 255], shade: of === 'glow' ? [0, 0, 0] : [c.r, c.g, c.b] }
  }

  /** One corner, from where it is in its shape to where that shape stands. Plain sums: a set has a hundred thousand of them. */
  private corner(e: ArrayLike<number>, x: number, y: number, z: number, ink: number[], dim = 1) {
    this.at.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14])
    this.tint.push(ink[0] * dim, ink[1] * dim, ink[2] * dim, ink[3])
  }

  /** Which way it looks, after turning. */
  private looks(e: ArrayLike<number>, x: number, y: number, z: number) {
    const [a, b, c] = [e[0] * x + e[3] * y + e[6] * z, e[1] * x + e[4] * y + e[7] * z, e[2] * x + e[5] * y + e[8] * z]
    const s = 1 / (Math.sqrt(a * a + b * b + c * c) || 1)
    this.face.push(a * s, b * s, c * s)
  }

  box(at: Point, size: Point, color: string, { of = 'plain', cell = 0.26, faces = 'flrtb', ghost, turn, fall = 1 }: Look = {}) {
    const m = this.here.clone().multiply(place({ at, turn }))
    const n = new Matrix3().getNormalMatrix(m)
    const { rgb, shade } = this.ink(color, of)
    const half = size.map((s) => s / 2)
    for (const side of faces) {
      const [o, u, w, look] = SIDES[side]
      const [across, up] = [u, w].map((way) => Math.hypot(...way.map((c, i) => c * half[i])))
      const [cols, rows] = [across, up].map((s) => Math.max(1, Math.ceil(s / cell - 0.01)))
      const start = this.at.length / 3
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
        const on = (a: number) => (o[a] + (u[a] * i) / cols + (w[a] * j) / rows) * half[a]
        this.corner(m.elements, on(0), on(1), on(2), rgb, fall + (1 - fall) * (j / rows))
        this.looks(n.elements, look[0], look[1], look[2])
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const a = start + j * (cols + 1) + i
        const [b, c, d] = [a + 1, a + cols + 1, a + cols + 2]
        // the cut runs the other way in every second square, so a shadow never shows a grain
        if ((i + j) % 2) this.index.push(a, b, d, a, d, c)
        else this.index.push(a, b, c, b, d, c)
      }
    }
    if (Kit.stops && !ghost) for (const side of 'fklrtb') {
      const [o, u, w] = SIDES[side]
      const v = new Vector3()
      const corner = (i: number, j: number) => v.set(...([0, 1, 2].map((a) => (o[a] + u[a] * i + w[a] * j) * half[a]) as Point)).applyMatrix4(m).toArray()
      const [a, b, c, d] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)]
      this.solid.push(...a, ...b, ...c, ...a, ...c, ...d)
      this.shade.push(...shade, ...shade)
    }
    return this
  }

  /** Any other shape. */
  put(shape: BufferGeometry, color: string, { of = 'plain', ghost, ...placed }: Look = {}) {
    const m = this.here.clone().multiply(place(placed))
    const n = new Matrix3().getNormalMatrix(m)
    const { rgb, shade } = this.ink(color, of)
    const { position, normal, shade: dim } = shape.attributes // a shape made of leaves says how bright each corner is
    const start = this.at.length / 3
    const [p, f] = [position.array, normal.array]
    const order = shape.index?.array ?? Array.from({ length: position.count }, (_, i) => i)
    // where a skin folds to a point it faces nowhere, and nothing there would have a colour: such a corner looks the way of its triangle
    for (let t = 0; t < order.length; t++) {
      const i = order[t] * 3
      if (f[i] || f[i + 1] || f[i + 2]) continue
      const [a, b, c] = [0, 1, 2].map((n) => new Vector3().fromArray(p, order[t - (t % 3) + n] * 3))
      ;[f[i], f[i + 1], f[i + 2]] = b.sub(a).cross(c.sub(a)).normalize().toArray()
    }
    for (let i = 0; i < position.count * 3; i += 3) {
      this.corner(m.elements, p[i], p[i + 1], p[i + 2], rgb, dim?.array[i / 3])
      this.looks(n.elements, f[i], f[i + 1], f[i + 2])
    }
    for (let i = 0; i < order.length; i++) this.index.push(start + order[i])
    if (Kit.stops && !ghost) for (let i = 0; i < order.length; i += 3) {
      for (let k = 0; k < 3; k++) this.solid.push(...this.at.slice((start + order[i + k]) * 3, (start + order[i + k]) * 3 + 3))
      this.shade.push(...shade)
    }
    return this
  }

  lamp(lamp: Lamp) {
    const v = new Vector3()
    const turned = (way?: Point) => way && (v.set(...way).transformDirection(this.here).multiplyScalar(Math.hypot(...way)).toArray() as Point)
    this.lamps.push({ ...lamp, at: v.set(...lamp.at).applyMatrix4(this.here).toArray() as Point, across: turned(lamp.across), up: turned(lamp.up) })
    return this
  }

  private facing() {
    const out = new Int8Array(this.count * 4)
    for (let i = 0, k = 0; i < this.face.length; i++, k += k % 4 === 2 ? 2 : 1) out[k] = Math.round(this.face[i] * 127)
    return out
  }

  private paint() {
    const out = new Uint8Array(this.tint.length)
    for (let i = 0; i < out.length; i++) out[i] = Math.round(Math.min(1, this.tint[i]) * 255)
    return out
  }

  get count() {
    return this.at.length / 3
  }

  /** Ready to draw. `light` is four bytes for every corner: lamp light in red, green and blue, then open sky. */
  geometry(light?: Uint8Array) {
    const g = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(this.at), 3))
      .setAttribute('normal', new BufferAttribute(this.facing(), 4, true))
      .setAttribute('tint', new BufferAttribute(this.paint(), 4, true))
    if (light) g.setAttribute('light', new BufferAttribute(light, 4, true))
    return g.setIndex(this.count > 65535 ? new BufferAttribute(new Uint32Array(this.index), 1) : new BufferAttribute(new Uint16Array(this.index), 1))
  }
}

/** A set is a list of named pieces: still things in as few pieces as possible, moving things in one each. */
export type Pieces = Record<string, Kit>
