/**
 * Smooth shapes: a skin stretched over a few curves, the way the body of a car is, and a pen that draws on it from
 * the front, the side, the back or above. x runs along the car towards its nose, y up, z out to its side.
 */
import { BufferAttribute, BufferGeometry, LatheGeometry, Vector2 } from 'three'
import type { Kit, Material, Point } from './kit.ts'

export type Ink = readonly [color: string, of?: Material]
type Flat = readonly [across: number, up: number]
/** Where one looks from: which two numbers of a point one sees, which is the depth, and which way is nearer. */
const VIEWS = { side: [0, 1, 2, 1], front: [2, 1, 0, 1], back: [2, 1, 0, -1], top: [0, 2, 1, 1] } as const
type View = keyof typeof VIEWS

type Body = {
  /** From the lower edge up to the middle of the top. Each runs from the middle of the front, round one side, to the middle of the back. */
  rings: Point[][]
  /** How sharp the edge along each ring is, and how sharp the corner at each point of the rings: 0 flows, 1 breaks. */
  edges?: number[]
  corners?: number[]
  /** Openings for the wheels: the middle, how wide, and the rings between which the skin gives way. */
  arches?: { x: number; y: number; r: number }[]
  /** The points between which every ring has the same x, so an opening can be cut there. */
  flank?: readonly [number, number]
  /** The last ring that gives way to an opening. */
  above?: number
  /** About how far one corner of the skin is from the next. */
  cell?: number
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = ([x, y, z]: Point): Point => { const s = 1 / (Math.hypot(x, y, z) || 1); return [x * s, y * s, z * s] }

/** Between b and c on a smooth curve through a, b, c and d, which stand `gaps` apart. `sharp` breaks it at b and at c. */
function between(a: Point, b: Point, c: Point, d: Point, gaps: number[], sharp: [number, number], t: number): Point {
  const [p, q, r] = gaps
  const [t2, t3] = [t * t, t * t * t]
  const [wa, wb, wc, wd] = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]
  return [0, 1, 2].map((i) => {
    const [before, here, after] = [(b[i] - a[i]) / p, (c[i] - b[i]) / q, (d[i] - c[i]) / r]
    const start = ((before * q + here * p) / (p + q)) * q * (1 - sharp[0])
    const end = ((here * r + after * q) / (q + r)) * q * (1 - sharp[1])
    return b[i] * wa + start * wb + c[i] * wc + end * wd
  }) as Point
}
/** The point as far beyond the last one as the one before it: in the middle of the car that is its mirror image. */
const beyond = (last: Point, before: Point, mirrored: boolean): Point => (mirrored ? [before[0], before[1], -before[2]] : [2 * last[0] - before[0], 2 * last[1] - before[1], 2 * last[2] - before[2]])

export class Skin {
  private tri: number[] = [] // nine numbers a corner of the skin on the near side: where it is, and which way it looks
  private seen: Partial<Record<View, Map<number, number[]>>> = {}
  private k: Kit

  constructor(k: Kit) { this.k = k }

  /** Stretches a skin over the rings and mirrors it. `ink` says what each patch of it is made of, or nothing for a hole. Returns the rim of every opening. */
  stretch({ rings, edges = [], corners = [], arches = [], flank = [0, 0], above = 1, cell = 0.09 }: Body, ink: (along: number, up: number) => Ink | null) {
    const [many, high] = [rings[0].length, rings.length]
    const mean = (n: number, dist: (i: number) => number) => { let sum = 0; for (let i = 0; i < n; i++) sum += dist(i); return Math.max(0.004, sum / n) }
    const long = Array.from({ length: many - 1 }, (_, i) => mean(high, (j) => far(rings[j][i], rings[j][i + 1])))
    const tall = Array.from({ length: high - 1 }, (_, j) => mean(many, (i) => far(rings[j][i], rings[j + 1][i])))
    const on = (list: number[], i: number) => list[Math.min(list.length - 1, Math.max(0, i))]
    const along = (ring: Point[], u: number): Point => {
      const i = Math.min(many - 2, Math.max(0, Math.floor(u)))
      const [b, c] = [ring[i], ring[i + 1]]
      return between(ring[i - 1] ?? beyond(b, c, !b[2]), b, c, ring[i + 2] ?? beyond(c, b, !c[2]), [on(long, i - 1), long[i], on(long, i + 1)], [corners[i] ?? 0, corners[i + 1] ?? 0], u - i)
    }
    const at = (u: number, v: number): Point => {
      const j = Math.min(high - 2, Math.max(0, Math.floor(v)))
      const [b, c] = [along(rings[j], u), along(rings[j + 1], u)]
      return between(j ? along(rings[j - 1], u) : beyond(b, c, false), b, c, rings[j + 2] ? along(rings[j + 2], u) : beyond(c, b, true), [on(tall, j - 1), tall[j], on(tall, j + 1)], [edges[j] ?? 0, edges[j + 1] ?? 0], v - j)
    }
    /** The nearest place to `from` where `ahead` stops being true, looking towards `to`. */
    const turn = (from: number, to: number, ahead: (v: number) => boolean) => { for (let n = 0; n < 16; n++) { const mid = (from + to) / 2; if (ahead(mid)) from = mid; else to = mid } return (from + to) / 2 }

    const steps = (gaps: number[]) => gaps.flatMap((g, i) => { const n = Math.max(1, Math.round(g / cell)); return Array.from({ length: n }, (_, s) => i + s / n) }).concat(gaps.length)
    const ups = steps(tall)
    let columns: { u: number; from: number; rim?: number }[] = steps(long).map((u) => ({ u, from: 0 }))
    arches.forEach(({ x, y, r }, which) => {
      const ways = 16
      const cut = Array.from({ length: ways + 1 }, (_, i) => {
        const to = x + r * Math.cos((i / ways) * Math.PI) * 0.9999
        const u = turn(flank[0], flank[1], (u) => at(u, 1)[0] > to)
        return { u, from: turn(0, above, (v) => { const p = at(u, v); return p[1] < y || Math.hypot(p[0] - x, p[1] - y) < r }), rim: which }
      })
      const [first, last] = [cut[0].u, cut[ways].u]
      columns = [...columns.filter(({ u }) => u < first - 0.02 || u > last + 0.02), { u: first, from: 0 }, ...cut, { u: last, from: 0 }].sort((a, b) => a.u - b.u || (a.u < (first + last) / 2 ? a.from - b.from : b.from - a.from))
    })
    const grid = columns.map(({ u, from }) => ups.map((v) => at(u, v < above ? from + (v * (above - from)) / above : v)))

    const flat = (p: Point) => Math.abs(p[2]) < 1e-4
    const face = grid.map((column, i) => column.map((p, j) => {
      const mirror = (q: Point): Point => [q[0], q[1], -q[2]]
      const [left, right] = [grid[i - 1]?.[j] ?? (flat(p) ? mirror(grid[i + 1][j]) : p), grid[i + 1]?.[j] ?? (flat(p) ? mirror(grid[i - 1][j]) : p)]
      const [low, top] = [column[j - 1] ?? p, column[j + 1] ?? mirror(column[j - 1])]
      const n = unit(cross([top[0] - low[0], top[1] - low[1], top[2] - low[2]], [right[0] - left[0], right[1] - left[1], right[2] - left[2]]))
      return flat(p) ? unit([n[0], n[1], 0]) : n
    }))

    // one shape for each ink, both sides of the car in it
    type Shape = { ink: Ink; at: number[]; face: number[]; index: number[]; known: Map<number, number> }
    const shapes = new Map<string, Shape>()
    for (let i = 0; i < grid.length - 1; i++) for (let j = 0; j < ups.length - 1; j++) {
      const what = ink((columns[i].u + columns[i + 1].u) / 2, (ups[j] + ups[j + 1]) / 2)
      if (!what) continue
      const shape: Shape = shapes.get(what.join()) ?? { ink: what, at: [], face: [], index: [], known: new Map() }
      shapes.set(what.join(), shape)
      const corner = (a: number, b: number, side: 1 | -1) => {
        const name = (a * ups.length + b) * side + (side < 0 ? -1 : 0)
        let n = shape.known.get(name)
        if (n === undefined) {
          shape.known.set(name, (n = shape.at.length / 3))
          const [[x, y, z], [p, q, r]] = [grid[a][b], face[a][b]]
          shape.at.push(x, y, z * side)
          shape.face.push(p, q, r * side)
        }
        return n
      }
      for (const side of [1, -1] as const) {
        const [a, b, c, d] = [corner(i, j, side), corner(i + 1, j, side), corner(i + 1, j + 1, side), corner(i, j + 1, side)]
        shape.index.push(...(side > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]))
      }
      for (const [a, b] of [[i, j], [i + 1, j + 1], [i + 1, j], [i, j], [i, j + 1], [i + 1, j + 1]]) this.tri.push(...grid[a][b], ...face[a][b])
    }
    for (const { ink: [color, of], at, face, index } of shapes.values()) this.k.put(shaped(at, face, index), color, { of })
    this.seen = {}
    return arches.map((_, which) => columns.flatMap(({ rim }, i) => (rim === which ? [grid[i][0]] : [])))
  }

  /** Where the skin is when one looks at it there, and which way it faces. */
  find(view: View, a: number, b: number): [Point, Point] | undefined {
    const [ia, ib, depth, near] = VIEWS[view]
    const size = 0.08
    const name = (i: number, j: number) => i * 1000 + j
    const cells = (this.seen[view] ??= (() => {
      const map = new Map<number, number[]>()
      for (let t = 0; t < this.tri.length; t += 18) {
        const [as, bs] = [ia, ib].map((n) => [0, 6, 12].map((c) => Math.floor(this.tri[t + c + n] / size)))
        for (let i = Math.min(...as); i <= Math.max(...as); i++) for (let j = Math.min(...bs); j <= Math.max(...bs); j++) { const list = map.get(name(i, j)); if (list) list.push(t); else map.set(name(i, j), [t]) }
      }
      return map
    })())
    let best: [Point, Point] | undefined
    for (const t of cells.get(name(Math.floor(a / size), Math.floor(b / size))) ?? []) {
      const p = (c: number, n: number) => this.tri[t + c * 6 + n]
      const [ax, ay, bx, by, cx, cy] = [p(0, ia), p(0, ib), p(1, ia), p(1, ib), p(2, ia), p(2, ib)]
      const whole = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
      if (Math.abs(whole) < 1e-9) continue
      const u = ((by - cy) * (a - cx) + (cx - bx) * (b - cy)) / whole
      const v = ((cy - ay) * (a - cx) + (ax - cx) * (b - cy)) / whole
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue
      const mix = (n: number) => p(0, n) * u + p(1, n) * v + p(2, n) * (1 - u - v)
      if (!best || mix(depth) * near > best[0][depth] * near) best = [[mix(0), mix(1), mix(2)], unit([mix(3), mix(4), mix(5)])]
    }
    return best
  }

  /** Lays rows of points on the skin and fills in between. Seen from the side it is on both sides, seen from the front, the back or above it is mirrored, or not with `once`. */
  private lay(view: View, rows: Flat[][], [color, of]: Ink, { lift = 0.003, once = false, far = false, ghost = true }: Laid = {}) {
    const [at, face, index]: number[][] = [[], [], []]
    const wide = rows[0].length
    const sides = view === 'side' ? (far ? [1, -1] : [1]) : once ? [1] : [1, -1]
    for (const side of sides) {
      const start = at.length / 3
      for (const row of rows) for (const [a, b] of row) {
        const found = view === 'side' ? this.find(view, a, b) : this.find(view, view === 'top' ? a : Math.abs(a), view === 'top' ? Math.abs(b) : b)
        if (!found) { const n = at.length; at.push(...(n ? at.slice(n - 3) : [0, 0, 0])); face.push(...(n ? face.slice(n - 3) : [0, 1, 0])); continue }
        const flip = side * (view === 'side' ? 1 : (view === 'top' ? b : a) < 0 ? -1 : 1)
        const [p, n] = found
        at.push(p[0] + n[0] * lift, p[1] + n[1] * lift, (p[2] + n[2] * lift) * flip)
        face.push(n[0], n[1], n[2] * flip)
      }
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < wide - 1; i++) { const a = start + j * wide + i; index.push(a, a + 1, a + wide + 1, a, a + wide + 1, a + wide) }
    }
    // whichever way it was drawn, its front looks away from the skin
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((n) => at.slice(index[t + n] * 3, index[t + n] * 3 + 3) as Point)
      const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])
      if (n[0] * face[index[t] * 3] + n[1] * face[index[t] * 3 + 1] + n[2] * face[index[t] * 3 + 2] < 0) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]]
    }
    this.k.put(shaped(at, face, index), color, { of, ghost })
    return this
  }

  /** Fills the space between two lines with the same number of points. */
  patch(view: View, top: Flat[], low: Flat[], ink: Ink, more: Laid = {}) {
    const many = top.slice(1).map((_, i) => Math.max(...[top, low].map((p) => pieces(p[i], p[i + 1]))))
    const [a, b] = [fine(top, more, many), fine(low, more, many)]
    const rows = Math.max(1, Math.ceil(Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]))) / 0.07))
    return this.lay(view, Array.from({ length: rows + 1 }, (_, j) => a.map((p, i) => [lerp(p[0], b[i][0], j / rows), lerp(p[1], b[i][1], j / rows)] as const)), ink, more)
  }

  /** A line through points: a gap, a strip of rubber, a crease of light. */
  line(view: View, points: Flat[], wide: number, ink: Ink, more: Laid = {}) {
    const p = fine(points, more)
    const edge = (s: number) => p.map(([a, b], i) => {
      const [before, after] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]
      const [da, db] = [after[0] - before[0], after[1] - before[1]]
      const d = Math.hypot(da, db) || 1
      return [a - (db / d) * s, b + (da / d) * s] as const
    })
    return this.lay(view, [edge(wide / 2), edge(-wide / 2)], ink, { lift: 0.0025, ...more })
  }

  /** A round spot, or a ring from `hole` outwards. */
  spot(view: View, [a, b]: Flat, r: number, ink: Ink, { hole = 0, flat = 1, ...more }: Laid & { hole?: number; flat?: number } = {}) {
    const ring = (r: number) => Array.from({ length: 21 }, (_, i) => [a + Math.cos((i * Math.PI) / 10) * r, b + Math.sin((i * Math.PI) / 10) * r * flat] as const)
    return this.lay(view, [ring(hole), ring((hole + r) / 2), ring(r)], ink, more)
  }
}
type Laid = { /** how far above the skin */ lift?: number; once?: boolean; /** on the side nobody sees too */ far?: boolean; ghost?: boolean; /** flows through its points, instead of going straight from one to the next */ smooth?: boolean }

const shaped = (at: number[], face: number[], index: number[]) => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(face), 3)).setIndex(index)

const pieces = (a: Flat, b: Flat) => Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.06))
/** More points on a line, so it can follow a round skin. */
function fine(p: Flat[], { smooth }: Laid, many?: number[]): Flat[] {
  return p.slice(1).flatMap((to, i) => {
    const from = p[i]
    const n = many?.[i] ?? pieces(from, to)
    const [a, d] = [p[i - 1] ?? from, p[i + 2] ?? to]
    return Array.from({ length: n }, (_, s) => {
      const t = (s + 1) / n
      const on = (c: 0 | 1) => (smooth ? 0.5 * (2 * from[c] + (to[c] - a[c]) * t + (2 * a[c] - 5 * from[c] + 4 * to[c] - d[c]) * t * t + (3 * from[c] - a[c] - 3 * to[c] + d[c]) * t * t * t) : lerp(from[c], to[c], t))
      return [on(0), on(1)] as const
    })
  }).toSpliced(0, 0, p[0])
}

/** A pipe that bends smoothly through its points. With `wide` it is a flat band, that many times as wide along `way` as it is thick. */
export function pipe(k: Kit, points: Point[], r: number | ((t: number) => number), color: string, { of = 'metal' as Material, round = 8, ghost = false, steps = 5, wide = undefined as { way: Point; by: number } | undefined } = {}) {
  const at: Point[] = points.slice(1).flatMap((to, i) => Array.from({ length: steps }, (_, s) => between(points[i - 1] ?? beyond(points[i], to, false), points[i], to, points[i + 2] ?? beyond(to, points[i], false), [1, 1, 1], [0, 0], (s + 1) / steps))).toSpliced(0, 0, points[0])
  const [place, face, index]: number[][] = [[], [], []]
  let side: Point = [0, 0, 1]
  at.forEach((p, i) => {
    const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]]
    const way = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    // each ring keeps the turn of the one before, so the pipe never twists
    let up = cross(way, wide?.way ?? side)
    if (Math.hypot(...up) < 0.1) up = cross(way, [0, 1, 0])
    up = unit(up)
    side = unit(cross(up, way))
    const thick = typeof r === 'number' ? r : r(i / (at.length - 1))
    for (let n = 0; n <= round; n++) {
      const [c, s] = [Math.cos((n / round) * 6.28319), Math.sin((n / round) * 6.28319)]
      const by = wide?.by ?? 1
      const out = (a: number, b: number) => [0, 1, 2].map((n) => up[n] * c * a + side[n] * s * b) as Point
      const o = out(thick, thick * by)
      place.push(p[0] + o[0], p[1] + o[1], p[2] + o[2])
      face.push(...unit(out(by, 1)))
      if (i && n) { const q = i * (round + 1) + n; index.push(q - round - 2, q - round - 1, q, q - round - 2, q, q - 1) }
    }
  })
  k.put(shaped(place, face, index), color, { of, ghost })
}

/** Turned on a lathe round the z axis. Its outline runs from the middle of the front outwards and to the back; the other way round it shows its inside. */
export const lathe = (k: Kit, points: [r: number, z: number][], [color, of]: Ink, round = 30) => k.put(new LatheGeometry(points.map(([r, z]) => new Vector2(r, z)).reverse(), round), color, { of, turn: [Math.PI / 2, 0, 0] })
