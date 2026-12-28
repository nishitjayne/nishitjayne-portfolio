/**
 * Works out how light falls on a set, so the page only has to show it: soft shadows, dark corners, and warm light
 * that spills out of a shop and bounces off its walls. From every corner of every surface it follows a few hundred
 * light rays through the set, the way a film renderer does.
 *
 *   npm run bake                 every set, good enough to publish
 *   npm run bake street 64       one set, quick and grainy, while building
 *   npm run bake cat             the cat, which casts no light but is worked out beforehand too
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { gzipSync } from 'node:zlib'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { Color, Vector3 } from 'three'
import { LAMP_MAX, SKY_MAX, corners, pack } from '../components/scene/light.ts'
import { Kit, type Lamp, type Pieces, type Point } from '../components/scene/kit.ts'
import { baked } from './cat.ts'

const SETS: Record<string, () => Promise<{ default: () => Pieces }>> = {
  street: () => import('../components/street/set.ts'),
  market: () => import('../components/market/set.ts'),
  websites: () => import('../components/websites/set.ts'),
  games: () => import('../components/games/set.ts'),
}

/** Numbers that every helper can read without a copy of its own. */
const floats = (from: ArrayLike<number>) => { const out = new Float32Array(new SharedArrayBuffer(from.length * 4)); out.set(from); return out }
const whole = (from: ArrayLike<number>) => { const out = new Int32Array(new SharedArrayBuffer(from.length * 4)); out.set(from); return out }

/** A tree of boxes round the triangles, so a ray only looks at the few it could hit. */
function tree(solid: Float32Array) {
  const n = solid.length / 9
  const order = Int32Array.from({ length: n }, (_, i) => i)
  const low = new Float32Array(n * 3).fill(Infinity)
  const high = new Float32Array(n * 3).fill(-Infinity)
  for (let i = 0; i < n; i++) for (let c = 0; c < 9; c++) {
    low[i * 3 + (c % 3)] = Math.min(low[i * 3 + (c % 3)], solid[i * 9 + c])
    high[i * 3 + (c % 3)] = Math.max(high[i * 3 + (c % 3)], solid[i * 9 + c])
  }
  const box: number[] = [] // six numbers a node
  const next: number[] = [] // two a node: [left child, 0] or [first triangle, how many]
  const build = (from: number, to: number) => {
    const me = next.length / 2
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    for (let i = from; i < to; i++) for (let a = 0; a < 3; a++) {
      b[a] = Math.min(b[a], low[order[i] * 3 + a])
      b[a + 3] = Math.max(b[a + 3], high[order[i] * 3 + a])
    }
    box.push(...b)
    next.push(from, to - from)
    if (to - from <= 4) return me
    // cut where the two halves are cheapest to search, trying twelve places along each way
    let best = Infinity
    let axis = 0
    let cut = 0
    for (let a = 0; a < 3; a++) {
      const wide = b[a + 3] - b[a]
      if (wide < 1e-6) continue
      for (let k = 1; k < 13; k++) {
        const at = b[a] + (wide * k) / 13
        const s = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
        const many = [0, 0]
        for (let i = from; i < to; i++) {
          const t = order[i] * 3
          const side = (low[t + a] + high[t + a]) / 2 < at ? 0 : 1
          many[side]++
          for (let c = 0; c < 3; c++) {
            s[side * 6 + c] = Math.min(s[side * 6 + c], low[t + c])
            s[side * 6 + 3 + c] = Math.max(s[side * 6 + 3 + c], high[t + c])
          }
        }
        if (!many[0] || !many[1]) continue
        const skin = (o: number) => { const [x, y, z] = [0, 1, 2].map((c) => s[o + 3 + c] - s[o + c]); return x * y + y * z + z * x }
        const cost = many[0] * skin(0) + many[1] * skin(6)
        if (cost < best) { best = cost; axis = a; cut = at }
      }
    }
    if (best === Infinity) return me
    let mid = from
    for (let i = from; i < to; i++) {
      const t = order[i]
      if ((low[t * 3 + axis] + high[t * 3 + axis]) / 2 < cut) { order[i] = order[mid]; order[mid++] = t }
    }
    const left = build(from, mid)
    const right = build(mid, to)
    next[me * 2] = -left - 1
    next[me * 2 + 1] = -right - 1
    return me
  }
  build(0, n)
  return { order: whole(order), box: floats(box), next: whole(next) }
}

type Job = {
  at: Float32Array; face: Float32Array; /** from each corner to the middle of the triangles that meet in it */ into: Float32Array; solid: Float32Array; shade: Float32Array; order: Int32Array; box: Float32Array; next: Int32Array
  lamps: Lamp[]; samples: number; turn: Int32Array; out: Float32Array
}

/** One helper: takes a hundred corners at a time until there are none left. The loops are written out plainly, for speed. */
function help(job: Job) {
  const { at, face, into, solid, shade, order, box, next, samples, turn, out } = job
  const lamps = job.lamps.map((l) => {
    const c = new Color(l.color)
    const a = l.across && new Vector3(...l.across)
    const u = l.up && new Vector3(...l.up)
    return { r: l.r ?? 0.08, red: c.r * l.power, green: c.g * l.power, blue: c.b * l.power, a, u, n: a && u && a.clone().cross(u).normalize() }
  })
  const many = lamps.length
  const lampAt = Float64Array.from(job.lamps.flatMap((l) => l.at))
  const lampPower = Float64Array.from(job.lamps.map((l) => l.power))
  // triangles in the order the tree wants them: a corner, then the two edges from it
  const tri = new Float32Array(order.length * 9)
  for (let i = 0; i < order.length; i++) for (let c = 0; c < 9; c++) tri[i * 9 + c] = solid[order[i] * 9 + c] - (c > 2 ? solid[order[i] * 9 + (c % 3)] : 0)
  let seed = 1
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296 }
  const stack = new Int32Array(128)
  let hit = -1
  let far = 0
  /** Fills `hit` and `far`; with `any` it stops at the first thing in the way. */
  const shoot = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, limit: number, any: boolean) => {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz
    hit = -1
    far = limit
    let top = 1
    stack[0] = 0
    while (top) {
      const node = stack[--top]
      const b = node * 6
      const x0 = (box[b] - ox) * ix, x1 = (box[b + 3] - ox) * ix
      const y0 = (box[b + 1] - oy) * iy, y1 = (box[b + 4] - oy) * iy
      const z0 = (box[b + 2] - oz) * iz, z1 = (box[b + 5] - oz) * iz
      const near = Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1, 0)
      if (near > Math.min(x0 > x1 ? x0 : x1, y0 > y1 ? y0 : y1, z0 > z1 ? z0 : z1, far)) continue
      const first = next[node * 2]
      if (first < 0) {
        // the nearer half first: whatever it hits saves a look at the other
        const l = -first - 1, r = -next[node * 2 + 1] - 1
        const p = l * 6, q = r * 6
        const ahead = (box[p] + box[p + 3] - box[q] - box[q + 3]) * dx + (box[p + 1] + box[p + 4] - box[q + 1] - box[q + 4]) * dy + (box[p + 2] + box[p + 5] - box[q + 2] - box[q + 5]) * dz
        stack[top++] = ahead > 0 ? l : r
        stack[top++] = ahead > 0 ? r : l
        continue
      }
      for (let i = first, end = first + next[node * 2 + 1]; i < end; i++) {
        const t = i * 9
        const e1x = tri[t + 3], e1y = tri[t + 4], e1z = tri[t + 5], e2x = tri[t + 6], e2y = tri[t + 7], e2z = tri[t + 8]
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x
        const det = e1x * px + e1y * py + e1z * pz
        if (det > -1e-9 && det < 1e-9) continue
        const inv = 1 / det
        const sx = ox - tri[t], sy = oy - tri[t + 1], sz = oz - tri[t + 2]
        const u = (sx * px + sy * py + sz * pz) * inv
        if (u < 0 || u > 1) continue
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x
        const v = (dx * qx + dy * qy + dz * qz) * inv
        if (v < 0 || u + v > 1) continue
        const d = (e2x * qx + e2y * qy + e2z * qz) * inv
        if (d > 1e-4 && d < far) { far = d; hit = i; if (any) return }
      }
    }
  }
  /** The lamps that reach a spot, and the odds of picking each. */
  type Near = { count: number; list: Int32Array; odds: Float64Array }
  const none = (): Near => ({ count: 0, list: new Int32Array(many), odds: new Float64Array(many) })
  const look = (x: number, y: number, z: number, near: Near) => {
    let sum = 0
    let n = 0
    for (let i = 0; i < many; i++) {
      const dx = lampAt[i * 3] - x, dy = lampAt[i * 3 + 1] - y, dz = lampAt[i * 3 + 2] - z
      const w = lampPower[i] / (dx * dx + dy * dy + dz * dz + 0.05)
      if (w > 0.002) { near.list[n] = i; near.odds[n++] = sum += w }
    }
    for (let i = 0; i < n; i++) near.odds[i] /= sum
    near.count = n
  }
  let red = 0, green = 0, blue = 0
  /** Light straight from one lamp, picked at random and weighed up for the rest. */
  const lampLight = (x: number, y: number, z: number, nx: number, ny: number, nz: number, near: Near) => {
    red = green = blue = 0
    if (!near.count) return
    const pick = rnd()
    let k = 0
    while (k < near.count - 1 && near.odds[k] < pick) k++
    const odds = near.odds[k] - (k ? near.odds[k - 1] : 0)
    const i = near.list[k]
    const l = lamps[i]
    let dx = lampAt[i * 3] - x, dy = lampAt[i * 3 + 1] - y, dz = lampAt[i * 3 + 2] - z
    const s = rnd() * 2 - 1
    if (l.a && l.u) {
      const t = rnd() * 2 - 1
      dx += l.a.x * s + l.u.x * t; dy += l.a.y * s + l.u.y * t; dz += l.a.z * s + l.u.z * t
    } else {
      const round = rnd() * 6.28319, flat = Math.sqrt(1 - s * s) * l.r
      dx += Math.cos(round) * flat; dy += s * l.r; dz += Math.sin(round) * flat
    }
    const d2 = dx * dx + dy * dy + dz * dz
    const d = Math.sqrt(d2)
    dx /= d; dy /= d; dz /= d
    const slope = nx * dx + ny * dy + nz * dz
    if (slope <= 0) return
    const shines = l.n ? -(l.n.x * dx + l.n.y * dy + l.n.z * dz) : 1
    if (shines <= 0) return
    shoot(x, y, z, dx, dy, dz, d - 0.02, true)
    if (hit >= 0) return
    const g = (slope * shines) / (Math.PI * (d2 + 0.02) * odds)
    red = l.red * g; green = l.green * g; blue = l.blue * g
  }
  const [here, there] = [none(), none()]
  /** Works out the light on a corner, or on a spot so far along its way to the middle of its triangles. False when the rays find none there. One in a thousand slips out past an edge even of a closed box, so a few do not count. */
  const gather = (i: number, way: number, samples: number) => {
    const nx = face[i * 3], ny = face[i * 3 + 1], nz = face[i * 3 + 2]
    const vx = at[i * 3] + into[i * 3] * way + nx * 0.006, vy = at[i * 3 + 1] + into[i * 3 + 1] * way + ny * 0.006, vz = at[i * 3 + 2] + into[i * 3 + 2] * way + nz * 0.006
    let sumR = 0, sumG = 0, sumB = 0, sumSky = 0, found = 0
    /** No single ray may outshine the rest: a speck. All three colours give way alike, or orange beside its lamp turns yellow. */
    const add = (r: number, g: number, b: number, most: number) => { const k = Math.min(1, most / Math.max(r, g, b, 1e-9)); sumR += r * k; sumG += g * k; sumB += b * k }
    const r1 = rnd(), r2 = rnd()
    look(vx, vy, vz, here)
    for (let s = 0; s < samples; s++) {
      lampLight(vx, vy, vz, nx, ny, nz, here)
      add(red, green, blue, 40)
      let lit = red + green + blue > 0
      let x = vx, y = vy, z = vz, ax = nx, ay = ny, az = nz, passR = 1, passG = 1, passB = 1
      for (let bounce = 0; bounce < 4; bounce++) {
        // the first step is spread evenly over the half ball, which is what keeps the result smooth
        const u = bounce ? rnd() : (r1 + (s + 0.5) / samples) % 1
        const v = bounce ? rnd() : (r2 + s * 0.6180339887) % 1
        const r = Math.sqrt(u), round = v * 6.2831853, h = Math.sqrt(1 - u)
        const sign = az >= 0 ? 1 : -1
        const a = -1 / (sign + az), b = ax * ay * a
        const p = r * Math.cos(round), q = r * Math.sin(round)
        const dx = (1 + sign * ax * ax * a) * p + b * q + ax * h
        const dy = sign * b * p + (sign + ay * ay * a) * q + ay * h
        const dz = -sign * ax * p - ay * q + az * h
        shoot(x, y, z, dx, dy, dz, 200, false)
        if (hit < 0) {
          // open sky: brighter above and behind the visitor than along the ground
          sumSky += (dy < -0.02 ? 0.05 : 0.62 + 0.62 * Math.max(0, -0.42 * dx + 0.55 * dy + 0.72 * dz)) * (passR * 0.3 + passG * 0.5 + passB * 0.2)
          lit ||= dy > -0.02
          break
        }
        const t = hit * 9
        ax = tri[t + 4] * tri[t + 8] - tri[t + 5] * tri[t + 7]
        ay = tri[t + 5] * tri[t + 6] - tri[t + 3] * tri[t + 8]
        az = tri[t + 3] * tri[t + 7] - tri[t + 4] * tri[t + 6]
        const len = (Math.sqrt(ax * ax + ay * ay + az * az) || 1) * (ax * dx + ay * dy + az * dz > 0 ? -1 : 1)
        ax /= len; ay /= len; az /= len
        x += dx * far + ax * 0.004; y += dy * far + ay * 0.004; z += dz * far + az * 0.004
        const own = order[hit] * 3
        passR *= shade[own]; passG *= shade[own + 1]; passB *= shade[own + 2]
        if (passR + passG + passB < 0.02) break
        look(x, y, z, there)
        lampLight(x, y, z, ax, ay, az, there)
        add(red * passR, green * passG, blue * passB, 12)
        lit ||= red + green + blue > 0
      }
      if (lit) found++
    }
    out[i * 4] = sumR / samples; out[i * 4 + 1] = sumG / samples; out[i * 4 + 2] = sumB / samples; out[i * 4 + 3] = sumSky / samples
    return found > samples * 0.02
  }
  const count = at.length / 3
  for (;;) {
    const from = Atomics.add(turn, 0, 100)
    if (from >= count) return
    for (let i = from, end = Math.min(count, from + 100); i < end; i++) {
      seed = (i * 7919 + 13) | 1
      for (let w = 0; w < 8; w++) rnd()
      // no light falls on a corner that is buried in something else, and a post with both its ends in a rail would be black all over: it borrows the light of the first free spot
      if (gather(i, 0, samples)) continue
      if (![0.06, 0.15, 0.3, 0.6, 1].some((way) => gather(i, way, 32) && gather(i, way, samples))) out[i * 4] = -1
    }
  }
}

function write(name: string, flat: Uint8Array, rays = 0) {
  const file = gzipSync(flat, { level: 9 })
  file.writeUInt32LE(rays, 4) // gzip has room for a date here that nobody reads. It says how finely the light was worked out
  mkdirSync('public/light', { recursive: true })
  writeFileSync(`public/light/${name}.gz`, file)
  return file
}

/** The light on every corner of these pieces: four numbers for each, how bright the lamps are there in red, green and blue, and how bright the sky. */
export async function shine(pieces: Pieces, samples: number) {
  const count = corners(pieces)
  const [at, face, solid, shade]: number[][] = [[], [], [], []]
  const [into, meet] = [new Float64Array(count * 3), new Uint8Array(count)]
  const index: number[] = []
  const lamps: Lamp[] = []
  const v = new Vector3()
  for (const kit of Object.values(pieces) as Kit[]) {
    const m = kit.where
    const first = at.length / 3
    for (let i = 0; i < kit.at.length; i += 3) {
      v.set(kit.at[i], kit.at[i + 1], kit.at[i + 2]).applyMatrix4(m)
      at.push(v.x, v.y, v.z)
      v.set(kit.face[i], kit.face[i + 1], kit.face[i + 2]).transformDirection(m)
      face.push(v.x, v.y, v.z)
    }
    for (let t = 0; t < kit.index.length; t += 3) {
      const three = [0, 1, 2].map((n) => first + kit.index[t + n])
      index.push(...three)
      for (const i of three) { meet[i]++; for (let a = 0; a < 3; a++) into[i * 3 + a] += (at[three[0] * 3 + a] + at[three[1] * 3 + a] + at[three[2] * 3 + a]) / 3 - at[i * 3 + a] }
    }
    for (let i = 0; i < kit.solid.length; i += 3) { v.set(kit.solid[i], kit.solid[i + 1], kit.solid[i + 2]).applyMatrix4(m); solid.push(v.x, v.y, v.z) }
    for (const s of kit.shade) shade.push(s)
    const way = (w?: Point) => w && (v.set(...w).transformDirection(m).multiplyScalar(Math.hypot(...w)).toArray() as Point)
    for (const l of kit.lamps) lamps.push({ ...l, at: v.set(...l.at).applyMatrix4(m).toArray() as Point, across: way(l.across), up: way(l.up) })
  }
  if (!solid.length) throw new Error('nothing in this set stops light')
  const triangles = floats(solid)
  const out = new Float32Array(new SharedArrayBuffer(count * 16))
  const job: Job = { at: floats(at), face: floats(face), into: floats(into.map((far, i) => far / (meet[Math.floor(i / 3)] || 1))), solid: triangles, shade: floats(shade), ...tree(triangles), lamps, samples, turn: new Int32Array(new SharedArrayBuffer(4)), out }
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 3) }, () => new Promise<void>((done, fail) => {
    new Worker(new URL(import.meta.url), { workerData: job }).on('message', () => done()).on('error', fail)
  })))
  // a corner of the floor in the middle of what stands on it has no free spot near by, and would pull the floor beside it into the dark: the foot of a wall sees half of what the open floor sees
  const buried = new Map<number, number[]>()
  index.forEach((i, n) => { if (out[i * 4] < 0) buried.set(i, (buried.get(i) ?? []).concat(index.slice(n - (n % 3), n - (n % 3) + 3).filter((o) => out[o * 4] >= 0))) })
  const half = [...buried].map(([i, lit]) => [i, [0, 1, 2, 3].map((c) => lit.reduce((sum, o) => sum + out[o * 4 + c], 0) / (lit.length * 2 || 1))] as const)
  for (const [i, light] of half) out.set(light, i * 4)
  const flat = new Uint8Array(count * 4)
  for (let i = 0; i < flat.length; i++) {
    const most = i % 4 === 3 ? Math.max(SKY_MAX, out[i]) : Math.max(LAMP_MAX, ...out.subarray(i - (i % 4), i - (i % 4) + 3)) // too bright to store? Then all three colours give way alike
    flat[i] = Math.round(Math.sqrt(out[i] / most) * 255)
  }
  return { flat, triangles: solid.length / 9, lamps: lamps.length }
}

async function bake(name: string, samples: number) {
  const began = performance.now()
  const { flat, triangles, lamps } = await shine((await SETS[name]()).default(), samples)
  const file = write(name, pack(flat), samples)
  console.log(`${name}: ${flat.length / 4} corners, ${triangles} triangles, ${lamps} lamps, ${samples} rays each, ${Math.round(file.length / 1024)} KB, ${((performance.now() - began) / 1000).toFixed(1)} s`)
}

if (!isMainThread) {
  help(workerData)
  parentPort!.postMessage('done')
} else if (import.meta.main) {
  Kit.stops = true
  const [which, samples] = process.argv.slice(2)
  if (!which || which === 'cat') write('cat', baked())
  for (const name of which ? [which].filter((n) => n in SETS) : Object.keys(SETS)) await bake(name, Number(samples ?? 1024))
}
