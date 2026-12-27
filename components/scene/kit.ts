/**
 * The building kit. Every set is put together from boxes and simple shapes in plain code, with no pictures or models to
 * download. It runs in the browser to draw a set, and in Node to work out how light falls on it (scripts/bake.ts).
 */
import { BufferAttribute, BufferGeometry, Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three'

export type Point = [number, number, number]

/** What something is made of. The shader draws the grain of each. */
export const MADE_OF = ['plain', 'plaster', 'paving', 'wood', 'tiles', 'metal', 'glow', 'leaf', 'city', 'cloth', 'fur'] as const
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
  /** what stops light: triangles, nine numbers each, and the colour they pass on */
  solid: number[] = []
  shade: number[] = []
  lamps: Lamp[] = []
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
    const before = this.here
    this.here = before.clone().multiply(place(placed))
    build()
    this.here = before
    return this
  }

  private ink(color: string, of: Material) {
    const c = new Color(color)
    // stored the way screens store colour, so the darks keep their steps; no two pieces are painted quite alike
    const out = c.clone().convertLinearToSRGB()
    const v = of === 'glow' ? 1 : 0.975 + this.rnd() * 0.05
    return { rgb: [out.r * v, out.g * v, out.b * v, MADE_OF.indexOf(of) / 255], shade: of === 'glow' ? [0, 0, 0] : [c.r, c.g, c.b] }
  }

  box(at: Point, size: Point, color: string, { of = 'plain', cell = 0.26, faces = 'flrtb', ghost, turn, fall = 1 }: Look = {}) {
    const m = this.here.clone().multiply(place({ at, turn }))
    const n = new Matrix3().getNormalMatrix(m)
    const { rgb, shade } = this.ink(color, of)
    const half = size.map((s) => s / 2)
    const v = new Vector3()
    for (const side of faces) {
      const [o, u, w, look] = SIDES[side]
      const [across, up] = [u, w].map((way) => Math.hypot(...way.map((c, i) => c * half[i])))
      const [cols, rows] = [across, up].map((s) => Math.max(1, Math.ceil(s / cell - 0.01)))
      const start = this.at.length / 3
      const nn = v.set(...look).applyMatrix3(n).normalize().toArray()
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
        v.set(...([0, 1, 2].map((a) => (o[a] + (u[a] * i) / cols + (w[a] * j) / rows) * half[a]) as Point)).applyMatrix4(m)
        this.at.push(v.x, v.y, v.z)
        this.face.push(nn[0], nn[1], nn[2])
        const dim = fall + (1 - fall) * (j / rows)
        this.tint.push(rgb[0] * dim, rgb[1] * dim, rgb[2] * dim, rgb[3])
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const a = start + j * (cols + 1) + i
        const [b, c, d] = [a + 1, a + cols + 1, a + cols + 2]
        // the cut runs the other way in every second square, so a shadow never shows a grain
        if ((i + j) % 2) this.index.push(a, b, d, a, d, c)
        else this.index.push(a, b, c, b, d, c)
      }
    }
    if (!ghost) for (const side of 'fklrtb') {
      const [o, u, w] = SIDES[side]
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
    const { position, normal } = shape.attributes
    const start = this.at.length / 3
    const v = new Vector3()
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position as BufferAttribute, i).applyMatrix4(m)
      this.at.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal as BufferAttribute, i).applyMatrix3(n).normalize()
      this.face.push(v.x, v.y, v.z)
      this.tint.push(...rgb)
    }
    const order = shape.index ? Array.from(shape.index.array) : Array.from({ length: position.count }, (_, i) => i)
    for (const i of order) this.index.push(start + i)
    if (!ghost) for (let i = 0; i < order.length; i += 3) {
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
    for (let i = 0; i < this.count; i++) for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(this.face[i * 3 + k] * 127)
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
      .setAttribute('tint', new BufferAttribute(new Uint8Array(this.tint.map((c) => Math.round(Math.min(1, c) * 255))), 4, true))
    if (light) g.setAttribute('light', new BufferAttribute(light, 4, true))
    return g.setIndex(this.count > 65535 ? new BufferAttribute(new Uint32Array(this.index), 1) : new BufferAttribute(new Uint16Array(this.index), 1))
  }
}

/** A set is a list of named pieces: still things in as few pieces as possible, moving things in one each. */
export type Pieces = Record<string, Kit>
