/** Everything on the street that moves or answers a click. Each part returns what it adds and what it does per picture. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh, PlaneGeometry, Points, RepeatWrapping, RingGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, type Object3D, type Texture } from 'three'
import { halo, hit, kit, sheet, turns, under } from '../scene/bits.ts'
import { between, cat, CHARCOAL, idle, SIT, STAND, stride, walk } from '../scene/cat.ts'
import { random, type Point } from '../scene/kit.ts'
import { LAMP, rod, tube, WARM } from '../scene/parts.ts'
import { letters, print } from '../scene/print.ts'
import { air, FILM, soft } from '../scene/soft.ts'
import type { Frame, Thing } from '../scene/stage.ts'
import { rickshaw } from '../scene/toys.ts'
import { lines } from './lines.ts'
import { parked } from './parked.ts'
import { GAP, HOME } from './set.ts'
import { shirts } from './shirts.ts'
import { SCREENS } from './shops.ts'
import { ears, hiss, honk, kick, purr, ring, tring } from './sound.ts'
import { open, town, wind } from './weather.ts'

export type Moment = Frame & { eye: Vector3; /** where the camera stands along the street */ at: number; late: number; wide: boolean; climb: number }
export type Mover = { objects: Object3D[]; things?: Thing[]; frame?: (m: Moment) => void }

const FLOOR = 0.2
const TAU = Math.PI * 2
const ease = (t: number) => t * t * (3 - 2 * t)
const span = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
/** How far this frame should move towards a goal, whatever the frame rate. */
const chase = (dt: number, k: number) => 1 - Math.exp(-dt * k)

/** The brass solar system in SpaceGrow's window, and the telescope above it that follows the mouse. */
function space(): Mover {
  const x = GAP
  const lamps: [Point, string, number][] = [[[x, 1.62, -1.2], '#ffc88a', 5]]
  const paint = soft({ lamps })
  const sun = new Mesh(kit((k) => k.put(new SphereGeometry(0.19, 22, 14), '#ffc163', { of: 'glow' })), paint)
  sun.position.set(x, 1.62, -1.2)
  const arms = ([['#b9a58c', 0.045, 0.36, 1.6], ['#e0b36a', 0.075, 0.5, 1.1], ['#4f8fc4', 0.082, 0.66, 0.8], ['#c4583a', 0.06, 0.8, 0.6], ['#d9b98a', 0.14, 0.98, 0.34]] as const).map(([ink, r, far, speed], i) => {
    const g = new Mesh(kit((k) => {
      rod(k, [0, 0, 0], [far, 0, 0], 0.008, '#b98f4a')
      k.put(new SphereGeometry(r, 16, 11), ink, { at: [far, 0.02, 0] })
      if (i === 4) k.put(new RingGeometry(r * 1.4, r * 2.1, 26), '#e9d3a4', { at: [far, 0.02, 0], turn: [-1.25, 0, 0] })
    }), soft({ lamps, both: true }))
    g.position.set(x, 1.6 + i * 0.012, -1.2)
    g.rotation.y = i * 1.9 + 0.6
    return Object.assign(g, { speed })
  })
  const scope = new Group()
  scope.position.set(x, 6.35, -1.35)
  const pipe = new Mesh(kit((k) => {
    k.put(tube(0.17, 1.2, 16), '#e6e0d0', { at: [0, 0, 0.5], turn: [Math.PI / 2, 0, 0], of: 'metal' })
    k.put(tube(0.225, 0.6, 16), '#e6e0d0', { at: [0, 0, 1.3], turn: [Math.PI / 2, 0, 0], of: 'metal' })
    for (const z of [0.98, 1.6, -0.1]) k.put(new TorusGeometry(z > 1 ? 0.225 : 0.18, 0.022, 6, 20), '#b98f4a', { at: [0, 0, z], of: 'metal' })
    k.put(new CircleGeometry(0.2, 18), '#7fb2ff', { at: [0, 0, 1.605], of: 'glow' })
  }), soft({ lamps: [[[x - 1, 6, 1], LAMP, 4], [[x, 6.1, -1], '#ff9f57', 1.4]], both: true }))
  scope.add(pipe)
  scope.rotation.order = 'YXZ'
  const say = turns(lines.scope)
  let quick = 0
  return {
    objects: [sun, ...arms, scope, halo([x, 1.62, -1.1], '#ffb45e', 2.6, 0.5)],
    things: [{ hit: hit([x, 6.3, -0.6], [3, 2.4, 2.4]), label: 'The telescope', tap: () => { quick = 1; return say() } }],
    frame({ time, dt, mouse, at }) {
      quick = Math.max(0, quick - dt * 0.35)
      for (const a of arms) a.rotation.y += dt * a.speed * (0.5 + quick * 7)
      const goal = Math.abs(at - x) < 6 ? mouse.x * 0.3 : 0
      scope.rotation.y += (-0.42 + goal + Math.sin(time * 0.13) * 0.06 - scope.rotation.y) * chase(dt, 2)
      scope.rotation.x += (-0.78 - mouse.y * 0.16 + Math.sin(quick * 9) * 0.1 - scope.rotation.x) * chase(dt, 2)
    },
  }
}

/** Dispatch Desk's belt: a box may only leave with all three stamps on it. */
function belt(): Mover {
  const x0 = GAP * 2
  const lamps: [Point, string, number][] = [[[x0 - 0.45, 2.7, -0.5], WARM, 8]]
  const paint = soft({ lamps })
  const gates = [-1.35, -0.45, 0.45]
  const boxes = Array.from({ length: 4 }, (_, i) => {
    const g = new Group()
    const [w, h] = [0.42 - (i % 2) * 0.06, 0.32 + (i % 3) * 0.05]
    g.add(new Mesh(kit((k) => { k.box([0, h / 2, 0], [w, h, 0.36], ['#c0915c', '#b0824e', '#c99f6a'][i % 3], {}); k.box([0, h / 2, 0.183], [0.07, h, 0.006], '#e6d3ac', { faces: 'f', cell: 9 }) }), paint))
    const marks = gates.map((_, n) => { const m = new Mesh(kit((k) => k.put(new CircleGeometry(0.04, 14), '#5fd08a', { of: 'glow' })), paint); m.position.set(-w / 2 + 0.075 + n * 0.1, h - 0.075, 0.188); g.add(m); return m })
    return Object.assign(g, { marks })
  })
  const stamps = gates.map((x) => {
    const m = new Mesh(kit((k) => { k.put(tube(0.03, 0.34, 8), '#c9ccd2', { at: [0, 0.17, 0], of: 'metal' }); k.box([0, 0, 0], [0.24, 0.07, 0.24], '#b3272b', {}) }), paint)
    m.position.set(x0 + x, 1.72, -0.95)
    return m
  })
  return {
    objects: [...boxes, ...stamps],
    frame({ time }) {
      // the belt moves one gate on, stops, and the stamps come down together
      const beat = time / 2.3
      const moved = Math.floor(beat) + ease(span(0, 0.45, beat % 1))
      const press = Math.sin(Math.PI * span(0.55, 0.85, beat % 1))
      boxes.forEach((b, i) => {
        const p = (moved + i) % 4
        b.position.set(x0 - 2.25 + p * 0.9, 1.03, -0.95)
        const done = p + (beat % 1 > 0.7 ? 0.02 : -0.9)
        b.marks.forEach((m, n) => { m.visible = done >= n + 1 })
        b.visible = p < 3.95
      })
      for (const s of stamps) s.position.y = 1.74 - press * 0.3
    },
  }
}

/** The picture house: a film reel of the six websites on its screen, and a small carousel turning behind the glass. */
function pictures(reel: Texture, bills: Texture): Mover {
  const x = GAP * 3
  const n = 6
  const view = (i: number): [number, number, number, number] => [0, 1 - (i + 1) / n, 1, 1 - i / n]
  const screen = new Mesh(new PlaneGeometry(2.2, 1.375), soft({ picture: reel, tinted: false, glow: 0.95 })) // a frame of the reel is 512 by 320
  screen.position.set(x, 4.72, 0.46)
  const crop = screen.material.uniforms.crop.value as number[]
  crop[1] = 1 / n
  const posters = new Mesh(sheet([-1, 1].map((s) => ({ at: [x + s * 2.69, 1.58, 0.07], size: [0.5, 1.46], view: s < 0 ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1] }))), soft({ picture: bills, tinted: false, glow: 0.6 }))
  const lamps: [Point, string, number][] = [[[x, 2.7, -0.6], WARM, 9]]
  const ring = new Group()
  ring.position.set(x, 0.46, -1.3)
  const r = 0.86
  ring.add(new Mesh(kit((k) => {
    for (let i = 0; i < 12; i++) k.put(new CylinderGeometry(0.06, 1.24, 0.4, 3, 1, true, (i * TAU) / 12, TAU / 12), i % 2 ? '#f1dfb6' : '#a3323b', { at: [0, 2.05, 0], of: 'cloth' })
    k.put(tube(0.07, 1.9, 12), '#c39a55', { at: [0, 0.95, 0], of: 'metal' })
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n
      const [px, pz] = [Math.sin(a) * r, Math.cos(a) * r]
      rod(k, [px, 0.02, pz], [px, 1.86, pz], 0.014, '#e0bd74')
      k.inside({ at: [px, 1.12, pz], turn: [0, a, 0] }, () => k.box([0, 0, -0.012], [0.78, 0.5, 0.02], '#c39a55', { of: 'metal', cell: 9, faces: 'flrtbk' }))
      k.put(new SphereGeometry(0.03, 6, 5), '#ffd08a', { at: [Math.sin(a + 0.26) * 1.24, 1.86, Math.cos(a + 0.26) * 1.24], of: 'glow' })
      k.put(new SphereGeometry(0.03, 6, 5), '#ffd08a', { at: [Math.sin(a + 0.78) * 1.24, 1.86, Math.cos(a + 0.78) * 1.24], of: 'glow' })
    }
  }), soft({ lamps, both: true })))
  ring.add(new Mesh(sheet(Array.from({ length: n }, (_, i) => { const a = (i * TAU) / n; return { at: [Math.sin(a) * (r + 0.002), 1.12, Math.cos(a) * (r + 0.002)] as Point, turn: a, size: [0.72, 0.45] as [number, number], view: view(i) } })), soft({ picture: reel, tinted: false, glow: 0.7, lamps })))
  return {
    objects: [screen, posters, ring],
    frame({ time, dt }) {
      ring.rotation.y -= dt * 0.35
      const t = time / 3
      crop[3] = 1 - (Math.floor(t) + ease(span(0.72, 1, t % 1)) + 1) / n
    },
  }
}

/** The market clock, set to the time it really is in Mumbai. Wound on by half a day its hands go round once, and night becomes day or day night. */
function clock(): Mover {
  const at: Point = [GAP * 4, 5.3, 0.075]
  const hand = (w: number, h: number) => { const m = new Mesh(kit((k) => k.box([0, h / 2 - 0.05, 0], [w, h, 0.012], '#2b2420', { cell: 9 })), soft({ lamps: [[[at[0], at[1], 1], WARM, 2]] })); m.position.set(...at); return m }
  const [hours, minutes] = [hand(0.04, 0.25), hand(0.026, 0.36)]
  let ahead = 0
  return {
    objects: [hours, minutes],
    things: [{ hit: hit([at[0], at[1], 0.3], [1.1, 1.1, 0.5]), label: 'Wind the clock', tap: wind }],
    frame({ dt }) {
      ahead += (town.ahead - ahead) * (dt ? chase(dt, 2) : 1)
      const now = (Date.now() / 60000 + 330 + ahead) % 720 // India is 330 minutes ahead of Greenwich
      hours.rotation.z = (-now / 720) * TAU
      minutes.rotation.z = (-(now % 60) / 60) * TAU
    },
  }
}

/** Nishit's two screens, the shirts of his two teams, and the ball on the porch. */
function study(): Mover {
  const x = GAP * 5
  const rnd = random(12)
  const code = print(256, 512, (c, w, h) => {
    c.fillStyle = '#0d1526'
    c.fillRect(0, 0, w, h)
    for (let y = 8, depth = 0; y < h; y += 16) {
      if (rnd() < 0.12) continue
      depth = Math.max(0, Math.min(4, depth + Math.round(rnd() * 2.4 - 1.2)))
      let at = 12 + depth * 14
      for (let i = 0; i < 1 + rnd() * 4; i++) {
        const long = 12 + rnd() * 46
        if (at + long > w - 10) break
        c.fillStyle = ['#7fd1b9', '#e8c07d', '#8fb7ff', '#e98f8f', '#c9d3e6'][Math.floor(rnd() * 5)]
        c.fillRect(at, y, long, 6)
        at += long + 7
      }
    }
  })
  code.wrapT = RepeatWrapping
  const glass = SCREENS.map(([dx, w, h, turn], i) => {
    const m = new Mesh(new PlaneGeometry(w, h).translate(0, 0.2 + h / 2, 0.045), soft({ picture: code, tinted: false, glow: 1.15 }))
    m.position.set(x + dx, 1.405, -2.24)
    m.rotation.y = turn
    m.material.uniforms.crop.value = [1, 0.32, 0, i * 0.4]
    return m
  })
  const lamps: [Point, string, number][] = [[[x - 0.6, 2.95, -0.9], WARM, 7]]
  const poster = print(256, 208, (c, w, h) => {
    c.fillStyle = '#1f2f56'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#e8c07d'; c.beginPath(); c.arc(128, 104, 44, 0, TAU); c.fill()
    c.strokeStyle = '#f1e2bf'; c.lineWidth = 8; c.beginPath(); c.ellipse(128, 104, 92, 20, -0.35, 0, TAU); c.stroke()
    for (const [a, b, r] of [[34, 40, 3], [70, 168, 2], [208, 36, 2.5], [226, 150, 3], [150, 24, 2]]) { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fillStyle = '#f1e2bf'; c.fill() }
  })
  const wall = new Mesh(new PlaneGeometry(0.54, 0.44), soft({ picture: poster, tinted: false, lamps }))
  wall.position.set(x - 0.6, 2.46, -2.45)
  // each shirt hangs from its hook, so it can swing
  const cloth = shirts()
  const hung = ([['My football team', -1.8, lines.barca], ['My cricket team', 0.6, lines.india]] as const).map(([label, dx, list], i) => {
    const m = new Mesh(new PlaneGeometry(0.86, 0.86).translate(0, -0.42, 0), soft({ picture: cloth, tinted: false, clear: true, lamps }))
    m.position.set(x + dx, 2.86, -2.42)
    m.material.uniforms.crop.value = [0.5, 1, i / 2, 0]
    const say = turns(list)
    const me = { m, moved: 9 }
    // the box stands in the window, in front of the house's own: that is where the shirt is seen from the street
    return Object.assign(me, { thing: { hit: hit([x + dx * 0.8, 2.22, 1.02], [0.72, 0.72, 0.2]), label, tap: () => { me.moved = 0; return say() } } })
  })
  // the ball: white with twelve dark patches, one at each corner of a twenty-sided shape
  const spots = Array.from(new IcosahedronGeometry(1).attributes.position.array as Float32Array)
  const skin = print(128, 64, (c, w, h) => {
    const pixels = c.createImageData(w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const [u, v] = [((i + 0.5) / w) * TAU, ((j + 0.5) / h) * Math.PI]
      const [a, b, d] = [-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)]
      let near = -1
      for (let s = 0; s < spots.length; s += 3) near = Math.max(near, a * spots[s] + b * spots[s + 1] + d * spots[s + 2])
      const ink = near > 0.93 ? 30 : near > 0.915 ? 140 : 236
      pixels.data.set([ink, ink, ink, 255], (j * w + i) * 4)
    }
    c.putImageData(pixels, 0, 0)
  })
  const r = 0.15
  const ball = new Mesh(new SphereGeometry(r, 24, 16), soft({ picture: skin, tinted: false, lamps: [[[x + 1.76, 2.84, 0.9], LAMP, 4], [[x + 3.3, 3.6, 2.4], LAMP, 9]] }))
  const porch = 0.665
  const home = new Vector3(x + 1.26, porch + r, 0.98) // at the top of the steps
  const dark = under(0.42, 0.42)
  ball.position.copy(home)
  ball.rotation.set(0.5, 0.4, 0)
  const speed = new Vector3()
  let away = false
  const say = turns(lines.ball)
  return {
    objects: [...glass, wall, ...hung.map((h) => h.m), ball, dark],
    things: [{ hit: hit([home.x, home.y + 0.08, home.z + 0.05], [0.62, 0.66, 0.5]), label: 'Kick the ball', tap: () => { speed.set(1.9, 4.6, -3.5); away = true; kick(); return say() } }, ...hung.map((h) => h.thing)],
    frame({ dt, time }) {
      for (const g of glass) g.material.uniforms.crop.value[3] = (g.position.x * 0.3 - time * 0.012) % 1
      for (const h of hung) { h.moved += dt; h.m.rotation.z = Math.sin(h.moved * 7) * 0.13 * Math.exp(-h.moved * 1.5) }
      // it flies against the door, falls, bounces out and rolls back to its place
      for (let left = away ? dt : 0; left > 1e-5; left -= 1 / 120) {
        const s = Math.min(left, 1 / 120)
        const p = ball.position
        const low = p.y <= porch + r + 0.002
        speed.x += ((home.x - p.x) * 7 - speed.x * (low ? 2.6 : 0.3)) * s
        speed.z += ((home.z - p.z) * 7 - speed.z * (low ? 2.6 : 0.3)) * s
        speed.y -= 9.8 * s
        p.addScaledVector(speed, s)
        if (p.z < 0.24) { p.z = 0.24; speed.z *= -0.42; speed.x *= 0.5 }
        if (p.y < porch + r) { p.y = porch + r; speed.y = speed.y < -0.5 ? speed.y * -0.6 : 0 }
        ball.rotation.x += (speed.z * s) / r
        ball.rotation.z -= (speed.x * s) / r
        if (low && speed.length() < 0.03 && p.distanceTo(home) < 0.01) away = false
      }
      dark.position.set(ball.position.x, porch + 0.012, ball.position.z)
      dark.material.uniforms.fade.value = 1 - Math.min(0.85, (ball.position.y - porch - r) * 1.3)
    },
  }
}

/** The kite on its string, over the first shop. */
function kite(): Mover {
  const body = new Mesh(kit((k) => {
    const [red, cream] = ['#d1382e', '#f1dfb6']
    const piece = (points: Point[], ink: string) => { const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3)); g.computeVertexNormals(); k.put(g, ink, { of: 'cloth' }) }
    const [t, r, b, l, m]: Point[] = [[0, 0.5, 0], [0.46, 0.06, 0], [0, -0.5, 0], [-0.46, 0.06, 0], [0, 0.06, 0.03]]
    piece([m, t, l], red); piece([m, l, b], cream); piece([m, b, r], red); piece([m, r, t], cream)
    k.put(new ConeGeometry(0.09, 0.16, 3), red, { at: [0, -0.56, 0] })
    rod(k, [0, 0.5, 0.02], [0, -0.5, 0.02], 0.008, '#5b3b24')
  }), soft({ both: true, glow: 0.42, lamps: [[[2, 6, 3], LAMP, 5]] }))
  const n = 18
  const ribbon = (ink: string) => {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array((n + 1) * 6), 3))
    g.setIndex(Array.from({ length: n }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3]).flat())
    const m = new Mesh(g, new ShaderMaterial({ uniforms: { ink: { value: new Color(ink) }, film: air.film }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 ink;uniform float film;void main(){gl_FragColor=vec4(ink,1.);if(film>.5)gl_FragColor=sRGBTransferOETF(gl_FragColor);}', side: DoubleSide }))
    m.frustumCulled = false
    return m
  }
  const [string, tail] = [ribbon('#c9c3d6'), ribbon('#d1382e')]
  const lay = (m: Mesh, at: (t: number) => Point, wide: (t: number) => number) => {
    const p = m.geometry.attributes.position as BufferAttribute
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = at(i / n)
      const [x2, y2] = at(Math.min(1, i / n + 0.02) === 1 ? i / n - 0.02 : i / n + 0.02)
      const [dx, dy] = [x2 - x, y2 - y]
      const l = Math.hypot(dx, dy) || 1
      const w = wide(i / n) / 2
      p.setXYZ(i * 2, x - (dy / l) * w, y + (dx / l) * w, z)
      p.setXYZ(i * 2 + 1, x + (dy / l) * w, y - (dx / l) * w, z)
    }
    p.needsUpdate = true
  }
  const box = hit([0, 0, 0], [1.5, 1.6, 0.6])
  const say = turns(lines.kite)
  let loop = 9
  return {
    objects: [body, string, tail],
    things: [{ hit: box, label: 'Fly the kite', tap: () => { loop = 0; return say() } }],
    frame({ time, dt, wide, at }) {
      loop += dt
      const away = Math.max(0, at - 3) * 0.55 // it climbs out of the way when the visitor walks on
      const home: Point = wide ? [3.65, 6.1 + away, 0.5] : [1.5, 8.3 + away, 0.5]
      // a click sends it once round, slowing down at the end
      const t = ease(Math.min(1, loop / 1.7))
      const [a, r] = [t * TAU, Math.sin(t * Math.PI) * 0.72]
      const x = home[0] + Math.sin(time * 0.7) * 0.22 + Math.sin(a) * r
      const y = home[1] + Math.sin(time * 1.1) * 0.13 + (1 - Math.cos(a)) * r * 0.9
      body.position.set(x, y, home[2])
      body.rotation.z = -0.34 + Math.sin(time * 0.9) * 0.14 - (t < 1 ? a : 0)
      body.rotation.y = Math.sin(time * 0.6) * 0.3
      box.position.copy(body.position)
      const from: Point = [2.38, 6.95, -0.1]
      lay(string, (s) => [from[0] + (x - from[0]) * s, from[1] + (y - from[1]) * s - Math.sin(s * Math.PI) * 0.35, from[2] + (home[2] - from[2]) * s], () => 0.014)
      const c = body.rotation.z
      const [bx, by] = [x + Math.sin(c) * 0.62, y - Math.cos(c) * 0.62]
      lay(tail, (s) => [bx + s * 0.55 + Math.sin(time * 3 - s * 6) * 0.1 * s, by - s * 0.75 + Math.cos(time * 2.4 - s * 5) * 0.06 * s, home[2]], (s) => 0.05 * (1 - s * 0.7))
    },
  }
}

/** The street cat. It keeps the visitor company: it walks, trots or gallops after them, then sits down and looks at them. */
function streetCat(): Mover {
  const BIG = 1.35
  const { mesh, pose } = cat(CHARCOAL, [[[0, 3.4, 3.4], LAMP, 8], [[0, 2.1, -0.2], WARM, 6]], SIT)
  const all = new Group()
  const shade = under(0.95, 0.42)
  shade.position.y = 0.012
  all.add(mesh, shade)
  all.scale.setScalar(BIG)
  const box = hit([0, 0, 0], [1, 0.9, 0.7])
  const say = turns(lines.cat)
  const lamps = mesh.material.uniforms.keyAt.value as Vector3[]
  let [x, way, turn, speed, still, rest, petted] = [-1.3, 1, 0, 0, 1, 1, 0]
  const head = [0, 0]
  return {
    objects: [all],
    things: [{ hit: box, label: 'Pet the cat', tap: () => { petted = 1; const said = say(); purr(said); return said } }],
    frame({ at, dt, time, wide, eye }) {
      const goal = at + (Math.abs(at - GAP * HOME) < 3 ? 0.2 : wide ? -1.35 : -1.5) // at the house the motorbike has its place
      if (Math.abs(goal - x) > 9) x = goal - Math.sign(goal - x) * 9 // it knows a shortcut
      const gap = goal - x
      const off = Math.abs(gap) > (speed ? 0.04 : 0.3)
      // it gets up before it goes, and stands a moment before it sits
      still = off ? 0 : still + dt
      rest += ((still > 0.25 ? 1 : 0) - rest) * chase(dt, off ? 14 : 5)
      if (off) way = Math.sign(gap)
      const want = off && rest < 0.4 ? Math.min(6.5, Math.max(0.45, Math.abs(gap) * 2.4)) : 0
      speed = want ? speed + (want - speed) * chase(dt, 7) : 0
      x += Math.min(Math.abs(gap), speed * dt) * way
      const v = Math.max(speed, 0.45) / BIG
      turn += (speed / BIG / stride(v)) * dt

      // it turns round on the visitor's side, and sits a little towards them
      const sits = still > 0.25 ? 0.5 : 0
      all.rotation.y += ((way > 0 ? -sits : sits - Math.PI) - all.rotation.y) * chase(dt, 7)
      all.position.set(x, FLOOR, 1.8)
      const [dx, dy, dz] = [eye.x - x, eye.y - FLOOR - 0.6, eye.z - 1.8]
      const aside = ((Math.atan2(-dz, dx) - all.rotation.y + Math.PI * 3) % TAU) - Math.PI
      const looks = Math.max(rest, 0.35 + Math.sin(time * 0.8) * 0.35) // on its way it only looks round now and then
      head[0] += (Math.max(-1.2, Math.min(1.2, aside)) * looks - head[0]) * chase(dt, 5)
      head[1] += (Math.atan2(dy, Math.hypot(dx, dz)) * looks - head[1]) * chase(dt, 5)
      petted = Math.max(0, petted - dt / 1.8)
      const happy = Math.sin(petted * Math.PI)
      const p = idle(between(between(STAND, walk(turn, v), Math.min(1, speed * 3)), SIT, ease(rest)), time)
      pose({ ...p, eyes: p.eyes * (1 - Math.min(1, happy * 1.3)), head: [p.head[0] + head[1] + happy * 0.12, head[0], happy * 0.3] })
      lamps[0].x = x + 0.6
      lamps[1].x = x - 0.8
      box.position.set(x, FLOOR + 0.42, 1.8)
    },
  }
}

/** An auto rickshaw that drives past now and then and refuses everything. */
function auto(): Mover {
  const paint = soft({ both: true, lamps: [[[0, 3.4, 7], LAMP, 11], [[0, 1.6, 2.4], WARM, 3]] })
  const all = new Group()
  all.name = 'auto'
  all.add(new Mesh(kit(rickshaw), paint))
  for (const z of [-0.31, 0.31]) all.add(halo([1.03, 0.84, z], '#ffd9a0', 1.2, 0.6))
  const box = hit([0, 0, 0], [2.8, 2, 1.5])
  const say = turns(lines.auto)
  let [x, wait, hurry] = [-99, 5, 0]
  return {
    objects: [all],
    things: [{ hit: box, label: 'Hail the auto', tap: () => { hurry = 3; return say() } }],
    frame({ at, dt, time, climb }) {
      if (wait > 0) { wait -= dt; if (wait <= 0) x = at - 14 } else {
        x += dt * (4.6 + hurry)
        if (x > at + 13) { wait = 11; x = -99 }
      }
      all.visible = box.visible = wait <= 0 && climb < 0.5
      box.visible = false
      all.position.set(x, Math.sin(time * 23) * 0.006, 5.1)
      box.position.set(x, 1, 5.1)
      if (wait > 0) hurry = 0
      paint.uniforms.keyAt.value[0].x = x + 1
      paint.uniforms.keyAt.value[1].x = Math.round(x / GAP) * GAP
    },
  }
}

/** The local train, far behind the wall. */
function train(): Mover {
  const side = print(1024, 64, (c, w, h) => {
    c.fillStyle = '#57524f'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#35234f'; c.fillRect(0, 40, w, 12)
    c.fillStyle = '#7c2a28'; c.fillRect(0, 34, w, 4)
    for (let car = 0; car < 4; car++) {
      const x0 = car * 256
      c.fillStyle = '#15161b'; c.fillRect(x0, 0, 5, h)
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 4 === 3 ? '#191a20' : '#ffd79a'; c.fillRect(x0 + 13 + i * 27, i % 4 === 3 ? 12 : 13, 19, i % 4 === 3 ? 44 : 15) }
    }
  })
  const long = 46
  const m = new Mesh(new PlaneGeometry(long, 2.5), soft({ picture: side, tinted: false, glow: 0.5 }))
  const box = hit([0, 2.5, -13], [long, 2.6, 0.5])
  const say = turns(lines.train)
  let [x, wait] = [-999, 9]
  return {
    objects: [m],
    things: [{ hit: box, label: 'The local train', tap: say }],
    frame({ at, dt, climb }) {
      if (wait > 0) { wait -= dt; if (wait <= 0) x = at + 46 } else { x -= dt * 17; if (x < at - 52) { wait = 17; x = -999 } }
      m.visible = wait <= 0 && climb < 0.6
      m.position.set(x, 2.55, -13)
      box.position.x = x
      Object.assign(ears, { at, up: climb, train: m.visible ? x - at : 99 })
    },
  }
}

/** Steam from the chai kettle, and the bell at the shrine. */
function small(): Mover {
  const puffs = Array.from({ length: 5 }, () => halo([0, 0, 0], '#cfd6e6', 0.3, 0.2))
  const bell = new Group()
  bell.position.set(GAP * 2 - 5.6, 2.14, 0.42)
  bell.add(new Mesh(kit((k) => {
    rod(k, [0, 0, 0], [0, -0.14, 0], 0.01, '#8a6a3a')
    k.put(new CylinderGeometry(0.045, 0.12, 0.18, 14, 1, true), '#d9a441', { at: [0, -0.23, 0], of: 'metal' })
    k.put(new SphereGeometry(0.047, 10, 7), '#d9a441', { at: [0, -0.145, 0], of: 'metal' })
    k.put(new TorusGeometry(0.12, 0.014, 6, 16), '#d9a441', { at: [0, -0.32, 0], turn: [Math.PI / 2, 0, 0], of: 'metal' })
    k.put(new SphereGeometry(0.03, 8, 6), '#8a6a3a', { at: [0, -0.34, 0], of: 'metal' })
  }), soft({ both: true, lamps: [[[GAP * 2 - 5.6, 1.7, 0.6], '#ffa552', 3]] })))
  let [rung, poured] = [9, 9]
  const [say, serve] = [turns(lines.bell), turns(lines.chai)]
  return {
    objects: [...puffs, bell],
    things: [
      { hit: hit([-5.3, 1.5, 0.75], [2.5, 2.6, 1.3]), label: 'Order a chai', tap: () => { poured = 0; hiss(); return serve() } },
      { hit: hit([GAP * 2 - 5.6, 1.7, 0.2], [2.4, 3, 1.8]), label: 'Ring the bell', tap: () => { rung = 0; ring(); return say() } },
    ],
    frame({ time, dt }) {
      poured += dt
      const steam = 1 + 1.5 * Math.min(1, poured * 6) * Math.exp(-poured * 1.1) // a cloud with every glass
      puffs.forEach((p, i) => {
        const t = (time * 0.32 + i / 5) % 1
        p.position.set(-5.44 + Math.sin(t * 5 + i) * 0.07 + t * 0.1, 1.7 + t * 0.85, 0.7)
        p.scale.setScalar((0.12 + t * 0.55) * steam)
        p.material.opacity = Math.sin(t * Math.PI)
      })
      rung += dt
      bell.rotation.z = Math.sin(rung * 8) * 0.55 * Math.exp(-rung * 1.1)
    },
  }
}

/** The board on the free plot. It carries the visitor's own shop name when there is one. */
function board(): Mover {
  const paint = (name: string) => print(1024, 672, (c, w) => {
    const say = (text: string, y: number, size: number, ink: string, weight = 800) => {
      let s = size
      c.font = `${weight} ${s}px ${letters()}`
      const wide = c.measureText(text).width
      if (wide > w * 0.88) { s *= (w * 0.88) / wide; c.font = `${weight} ${s}px ${letters()}` }
      c.fillStyle = ink
      c.fillText(text, w / 2, y)
    }
    c.textAlign = 'center'
    if (name) { say('Opening here soon', 170, 62, '#7a5a3c', 600); say(name, 392, 190, '#a5222c'); say('Built by Nishit Jain', 566, 62, '#2f5d6b', 600) } else { say('Your shop', 312, 210, '#a5222c'); say('could stand here', 474, 104, '#2f5d6b', 700) }
  })
  const m = new Mesh(new PlaneGeometry(4.1, 2.69), soft({ picture: paint(''), tinted: false, clear: true, lamps: [[[GAP * 6 - 1, 4.6, 1.1], LAMP, 7], [[GAP * 6 + 1, 4.6, 1.1], LAMP, 7]] }))
  m.position.set(GAP * 6, 3.15, -0.122)
  const name = (text: string) => { const old = m.material.uniforms.picture; old.value.dispose(); old.value = paint(text.trim().slice(0, 28)) }
  addEventListener('shop:name', (e) => name((e as CustomEvent<string>).detail))
  const asked = new URLSearchParams(location.search).get('shop')
  if (asked) name(asked)
  return { objects: [m] }
}

/** The last picture: two towers whose windows spell it out, and fireworks. On a night to celebrate those are over the whole street. */
function finale(): Mover {
  const font: Record<string, string[]> = {
    H: ['1...1', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'], I: ['111', '.1.', '.1.', '.1.', '.1.', '.1.', '111'], R: ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'],
    E: ['11111', '1....', '1....', '1111.', '1....', '1....', '11111'], M: ['1...1', '11.11', '1.1.1', '1.1.1', '1...1', '1...1', '1...1'],
  }
  const rnd = random(90)
  const tower = (word: string, x: number, rows: number, top: number) => {
    const wide = [...word].reduce((w, c) => w + font[c][0].length + 1, 3)
    const cell = 28
    const lit = new Set<string>()
    let from = 2
    for (const ch of word) { font[ch].forEach((line, j) => [...line].forEach((on, i) => { if (on === '1') lit.add(`${from + i},${top + j}`) })); from += font[ch][0].length + 1 }
    const windows = (letters: boolean) => print(wide * cell, rows * cell, (c, w, h) => {
      if (!letters) { c.fillStyle = '#141b30'; c.fillRect(0, 0, w, h) }
      for (let j = 1; j < rows; j++) for (let i = 0; i < wide; i++) {
        const [r, near] = [rnd(), j >= top - 1 && j <= top + 7]
        // each window of a letter has its own moment to come on: the fainter it is painted, the later
        if (letters && lit.has(`${i},${j}`)) c.fillStyle = `rgba(255,207,122,${0.16 + r * 0.84})`
        else if (letters) continue
        else c.fillStyle = r < (near ? 0.05 : 0.16) ? '#8a6a45' : '#1f2942'
        c.fillRect(i * cell + 5, j * cell + 5, cell - 10, cell - 8)
      }
    })
    const [w, h] = [wide * 0.52, rows * 0.72]
    const g = new Group()
    const [front, letters] = [false, true].map((l) => {
      const m = new Mesh(new PlaneGeometry(w, h), soft({ picture: windows(l), tinted: false, glow: 1.25, cut: l }))
      m.position.set(0, h / 2, l ? 2.56 : 2.52)
      return m
    })
    const block = new Mesh(kit((k) => { k.box([0, h / 2, 0], [w, h, 5], '#3b4763', { cell: 99 }); k.box([0, h + 0.7, 0], [w * 0.5, 1.4, 3], '#3b4763', { cell: 99 }); rod(k, [w * 0.12, h + 1, 0], [w * 0.12, h + 5, 0], 0.09, '#59627a') }), soft())
    g.add(block, front, letters)
    g.position.set(x, 0, -34)
    return Object.assign(g, { on: letters.material.uniforms.fade as { value: number } })
  }
  const a = tower('HIRE', 0, 31, 5)
  const b = tower('ME', 0, 27, 3)
  const n = 90
  const bursts = 6
  const at = new Float32Array(n * bursts * 3)
  const seed = new Float32Array(n * bursts * 2)
  for (let i = 0; i < n * bursts; i++) {
    const [u, v] = [rnd() * TAU, rnd() * 2 - 1]
    const f = Math.sqrt(1 - v * v)
    const s = 0.72 + rnd() * 0.28
    at.set([Math.cos(u) * f * s, v * s, Math.sin(u) * f * s], i * 3)
    seed.set([Math.floor(i / n), rnd()], i * 2)
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('seed', new BufferAttribute(seed, 2))
  const sparks = new Points(g, new ShaderMaterial({
    uniforms: { time: air.time, film: air.film, /** where the visitor is, how high it bursts, and over how much of the street */ spot: { value: new Vector3() }, size: { value: 1 }, show: { value: 0 } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec2 seed;
      uniform float time, size;
      uniform vec3 spot;
      varying vec3 vInk;
      varying float vFade;
      float hash(float n) { return fract(sin(n * 91.7) * 4375.5); }
      void main() {
        float turn = time / 3.4 + seed.x * .31;
        float t = fract(turn);
        float n = floor(turn) * 7. + seed.x;
        // each has its place in the city: the visitor walks past it, and it only comes round again out of sight
        vec3 at = vec3(mod(hash(n) * spot.z - spot.x, spot.z) - spot.z * .5 + spot.x, spot.y + hash(n + 3.) * 7., -30. - hash(n + 5.) * 8.);
        float r = (3.4 + hash(n + 8.) * 2.2) * (1. - exp(-t * 5.));
        at += position * r - vec3(0., t * t * 3.2, 0.);
        float pick = hash(n + 11.);
        vInk = pick < .3 ? vec3(1., .62, .18) : pick < .55 ? vec3(1., .28, .34) : pick < .8 ? vec3(.45, .85, 1.) : vec3(1., .92, .7);
        vFade = smoothstep(0., .04, t) * pow(1. - fract(turn), 1.6) * (.6 + .4 * sin(time * 30. + seed.y * 60.));
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
        gl_PointSize = size * (.5 + seed.y) * 44. / gl_Position.w;
      }`,
    fragmentShader: /* glsl */ `
      ${FILM}
      uniform float show;
      varying vec3 vInk;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        gl_FragColor = vec4(vInk * (1.6 * exp(-d * d * 5.)) * vFade * show, 1.);
        gl_FragColor = filmed(gl_FragColor);
      }`,
  }))
  sparks.frustumCulled = false
  return {
    objects: [a, b, sparks],
    frame({ at, climb, wide }) {
      const x = GAP * 6 + (wide ? 1.5 : 0)
      a.position.x = x - 4.6
      b.position.x = x + 7.9
      a.on.value = b.on.value = span(0.3, 0.86, climb) * 4
      const { show, size, spot } = sparks.material.uniforms
      show.value = Math.max(ease(span(0.6, 1, climb)), town.party ? 1 - span(0, 0.4, air.day.value) : 0)
      sparks.visible = show.value > 0
      if (town.party) spot.value.set(at, 11 + 13 * climb, 52); else spot.value.set(GAP * 6, 24, 27)
      size.value = innerHeight * Math.min(devicePixelRatio, 2) * 0.012
    },
  }
}

/** Things that stand still but have something to say. */
function talkers(): Mover {
  const spot = (at: Point, size: Point, label: string, list: readonly string[], sound = () => {}): Thing => { const say = turns(list); return { hit: hit(at, size), label, tap: () => { sound(); return say() } } }
  return {
    objects: [],
    things: [
      { hit: hit([1.35, 7.1, -1.5], [1.2, 1.4, 1.2]), label: 'Make it rain', tap: open },
      spot([GAP - 5.8, 2.2, 0.3], [3.8, 3.4, 1.6], 'The flame tree', lines.tree),
      spot([GAP * 3 - 5.35, 0.85, 3.75], [4, 1.6, 1.6], 'The taxi', lines.taxi, honk),
      spot([GAP * 4 - 5.5, 1.5, 0.75], [2.5, 2.6, 1.3], 'Order a vada pav', lines.vada),
      spot([GAP * 5 + 4.62, 0.8, -0.9], [1.9, 1.3, 0.6], 'Ring the bicycle bell', lines.cycle, tring),
    ],
  }
}

export const movers = (reel: Texture, bills: Texture): Mover[] => [space(), belt(), pictures(reel, bills), clock(), study(), kite(), streetCat(), auto(), train(), small(), board(), finale(), talkers(), parked()]
