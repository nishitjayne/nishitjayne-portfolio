/** The game on the television: a match that plays by itself, and penalties for whoever picks up the pad. */
import { BufferAttribute, ConeGeometry, Euler, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, Scene, Vector2, Vector3 } from 'three'
import { kit, sheet } from '../scene/bits.ts'
import { random, type Point } from '../scene/kit.ts'
import { letters, print } from '../scene/print.ts'
import { cheer as roar, fetched, kick as thump } from '../street/sound.ts'
import { glass, slab, world, write, type Game, type Shapes } from './glass.ts'
import { KEEPER, PITCH, STANDS, SUN, TEN } from './set.ts'

const [L, W] = PITCH
/** How far a shadow falls for every metre of height. */
const LEAN = [SUN[0] / SUN[1], SUN[2] / SUN[1]]
/** How narrow the camera on the roof looks. */
const FAR = 19
const chase = (dt: number, k: number) => 1 - Math.exp(-dt * k)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

type Man = { team: 0 | 1; home: [number, number]; x: number; z: number; vx: number; vz: number; step: number; face: number; /** how far a kick or a dive has gone, 0 to 1 */ kick: number; dive: number; side: number; /** the first of his nine marks */ mark: number }
/** Four, three, three, and the one between the posts. */
const FORM: [number, number][] = [[-47, 0], [-31, -20], [-34, -7], [-34, 7], [-31, 20], [-16, -12], [-19, 0], [-16, 12], [2, -19], [5, 0], [2, 19]]

const said = {
  start: 'penalties. Pick a corner',
  goal: ['top corner!', 'he went the wrong way', 'Visca!', 'and the keeper stays down'],
  saved: ['he read you', 'he guessed right', 'too close to his gloves'],
  wide: ['over the bar. Happens to the best', 'wide. The crowd says nothing'],
}

export function football(shapes: Shapes): Game {
  const { still, moving } = world('#b4d0ea', 0.62)
  const scene = new Scene()
  const camera = new PerspectiveCamera(FAR, 16 / 9, 0.5, 500)
  scene.add(new Mesh(shapes.ground.geometry, still), camera)
  const rnd = random(77)

  // the crowd: rows of heads and shirts, the same few rows again and again
  const people = print(1024, 256, (c, w, h) => {
    c.fillStyle = '#39404c'
    c.fillRect(0, 0, w, h)
    for (let row = 0; row < 8; row++) for (let i = 0; i < 64; i++) {
      const [x, y] = [i * 16 + 8 + (rnd() - 0.5) * 5, row * 32 + 14 + (rnd() - 0.5) * 5]
      if (rnd() < 0.05) continue
      const ink = rnd()
      c.fillStyle = ink < 0.34 ? '#23479f' : ink < 0.62 ? '#a3203f' : ink < 0.74 ? '#e8b93a' : ink < 0.9 ? '#d9dce2' : ['#3a6b4c', '#d2703a', '#5a4a80'][Math.floor(rnd() * 3)]
      c.beginPath(); c.ellipse(x, y + 13, 7.4, 9, 0, 0, 7); c.fill()
      if (rnd() < 0.2) { c.fillRect(x - 9, y - 10, 3.4, 18); c.fillRect(x + 6, y - 10, 3.4, 18) } // arms in the air
      c.fillStyle = ['#8d5a3b', '#c58c62', '#e0b08a', '#6b412a', '#d29b70'][Math.floor(rnd() * 5)]
      c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill()
    }
    c.fillStyle = 'rgba(22,26,44,.38)' // they sit in the shade, so the grass and the goal stay in front
    c.fillRect(0, 0, w, h)
  })
  people.wrapS = people.wrapT = RepeatWrapping
  const crowd = moving({ picture: people, tinted: false })
  for (const { at, size: [w, h], turn, steep } of STANDS) {
    const g = new PlaneGeometry(w, h)
    const uv = g.attributes.uv as BufferAttribute
    for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / 30, (uv.getY(i) * h) / 7.2)
    const m = new Mesh(g, crowd)
    m.position.set(...at)
    m.rotation.set(steep - Math.PI / 2, turn, 0, 'YXZ')
    m.translateZ(0.35)
    scene.add(m)
  }
  // the boards round the grass carry the names of the projects on the street
  const names = print(2048, 64, (c, w, h) => {
    const list = [['MEZVO SCAN', '#e2583e', '#fff'], ['DISPATCH DESK', '#1f8f8a', '#fff'], ['KALI HOUSE', '#20302a', '#f1e2bf'], ['DHUAN', '#5b2a86', '#ffd27a'], ['READY!', '#ffd84a', '#1b1730'], ['MAPLENEST', '#c0392b', '#fff'], ['VELMESA', '#0f2f3f', '#8fe0e8'], ['CUTTING CHAI', '#8a4a1f', '#ffe2ae']]
    list.forEach(([text, back, ink], i) => { c.fillStyle = back; c.fillRect((i * w) / 8, 0, w / 8, h); c.font = `800 38px ${letters()}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(text, ((i + 0.5) * w) / 8, h / 2 + 3, w / 8 - 18) })
  })
  names.wrapS = RepeatWrapping
  const led = moving({ picture: names, tinted: false, glow: 0.45 })
  scene.add(new Mesh(sheet([
    { at: [0, 0.55, -W - 3.1], size: [104, 1.1], view: [0, 0, 2, 1] },
    ...[-1, 1].map((s) => ({ at: [s * (L + 3.4), 0.55, 0] as Point, turn: (-s * Math.PI) / 2, size: [66, 1.1] as [number, number], view: [0, 0, 1.28, 1] as [number, number, number, number] })),
  ]), led))

  // ---- twenty-two men in one shape: the processor moves their corners, so all of them cost one drawing
  const { geometry: shape, marks } = shapes.crew
  shape.boundingSphere = null
  const [spot, look] = [shape.attributes.position as BufferAttribute, shape.attributes.normal as BufferAttribute]
  const [from, normals] = [spot.array.slice(), look.array.slice()]
  const ends = [...marks.slice(1), spot.count]
  const men = [0, 1].flatMap((team) => FORM.map(([hx, hz], i): Man => {
    const way = team ? -1 : 1
    return { team: team as 0 | 1, home: [hx * way, hz * way], x: hx * way, z: hz * way, vx: 0, vz: 0, step: rnd() * 6, face: 0, kick: 0, dive: 0, side: 1, mark: (team * 11 + i) * 9 }
  }))
  const crew = new Mesh(shape, moving())
  // their shadows are the same corners, pressed flat on the grass along the light
  const dark = shape.clone()
  dark.setIndex(shape.index)
  const low = new BufferAttribute(new Float32Array(from.length), 3)
  const [body, faces, flat] = [spot.array, look.array, low.array]
  dark.setAttribute('position', low)
  dark.setAttribute('normal', new BufferAttribute(new Int8Array(spot.count * 4).map((_, i) => (i % 4 === 1 ? 127 : 0)), 4, true))
  dark.setAttribute('tint', new BufferAttribute(new Uint8Array(spot.count * 4).map((_, i) => [22, 52, 20, 0][i % 4]), 4, true))
  const shade = new Mesh(dark, moving())
  crew.frustumCulled = shade.frustumCulled = false
  const ball = new Mesh(shapes.ball.geometry, moving())
  const spotted = new Mesh(new PlaneGeometry(0.34, 0.34).rotateX(-Math.PI / 2), moving({ picture: print(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(6,20,6,.75)'); g.addColorStop(1, 'rgba(6,20,6,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) }), tinted: false, clear: true }))
  // the arrow over whoever has the ball
  const arrow = new Mesh(kit((k) => k.put(new ConeGeometry(0.24, 0.32, 3), '#ffcf3a', { of: 'glow', turn: [Math.PI, 0, 0] })), moving())
  scene.add(crew, shade, ball, spotted, arrow)

  const [root, joint, turn, place, one] = [new Matrix4(), new Matrix4(), new Quaternion(), new Vector3(), new Vector3(1, 1, 1)]
  const bend = new Euler()
  const bones = Array.from({ length: 9 }, () => new Matrix4())
  /** Puts every joint of a man where his step, his kick or his dive wants it, then all his corners. */
  const pose = (m: Man) => {
    const speed = Math.hypot(m.vx, m.vz)
    const run = Math.min(1, speed / 5)
    const s = Math.sin(m.step)
    const kick = Math.sin(m.kick * Math.PI)
    const dive = Math.sin(Math.min(1, m.dive) * 1.57)
    const hop = Math.abs(Math.cos(m.step)) * 0.05 * run
    root.compose(place.set(m.x, 0.94 + hop - dive * 0.5 + Math.sin(Math.min(1, m.dive) * Math.PI) * 0.75, m.z), turn.setFromEuler(bend.set(0.05 + run * 0.16, m.face, -m.side * dive * 1.35, 'YXZ')), one)
    const set = (bone: number, up: number, at: Point, x: number, z = 0) => { joint.compose(place.set(...at), turn.setFromEuler(bend.set(x, 0, z, 'XYZ')), one); bones[bone].multiplyMatrices(up < 0 ? root : bones[up], joint) }
    const reach = dive * 2.9 // both arms over the head
    set(0, -1, [0, 0, 0], 0)
    for (const [i, a] of [[1, 1], [2, -1]]) {
      set(i, 0, [a * 0.215, 0.49, 0], a * s * 0.85 * run - reach, a * (0.12 + 0.05 * run) * (1 - dive))
      set(i + 2, i, [a * 0.012, -0.285, 0], -(0.25 + 1.15 * run) * (1 - dive))
      const legs = -a * s
      set(i + 4, 0, [a * 0.09, 0, 0], legs * 0.95 * run + (a < 0 ? -kick * 1.15 : kick * 0.2) - dive * 0.35, dive * a * 0.18)
      set(i + 6, i + 4, [0, -0.43, 0], (0.12 + Math.max(0, Math.cos(m.step + (a > 0 ? 0 : Math.PI))) * 1.5) * run + (a < 0 ? Math.sin(m.kick * 6.28) * 0.5 + (m.kick ? 0.2 : 0) : 0) + dive * 0.7)
    }
    for (let b = 0; b < 9; b++) {
      const [a0, a1, a2, , b0, b1, b2, , c0, c1, c2, , d0, d1, d2] = bones[b].elements
      const [first, end] = [marks[m.mark + b], ends[m.mark + b] * 3]
      for (let i = first * 3, n = first * 4; i < end; i += 3, n += 4) {
        const x = from[i], y = from[i + 1], z = from[i + 2], u = normals[n], v = normals[n + 1], w = normals[n + 2]
        const px = a0 * x + b0 * y + c0 * z + d0, up = a1 * x + b1 * y + c1 * z + d1, pz = a2 * x + b2 * y + c2 * z + d2
        const py = up < 0.012 ? 0.012 : up
        body[i] = px; body[i + 1] = py; body[i + 2] = pz
        faces[n] = a0 * u + b0 * v + c0 * w; faces[n + 1] = a1 * u + b1 * v + c1 * w; faces[n + 2] = a2 * u + b2 * v + c2 * w
        flat[i] = px - LEAN[0] * py; flat[i + 1] = 0.02; flat[i + 2] = pz - LEAN[1] * py
      }
    }
  }

  // ---- what the glass says
  const hud = glass(camera)
  const board = hud.plate([330, 54], [-1, 1], [22, 18], (c, [a, b]: [number, number], names: [string, string], time: string) => {
    slab(c, 0, 2, 328, 48, 6, '#0c111d')
    c.fillStyle = '#a3203f'; c.fillRect(0, 8, 5, 36)
    c.fillStyle = '#f2f2f4'; c.fillRect(235, 8, 4, 36)
    write(c, names[0], 14, 26, 25, '#fff', { wide: 66 })
    slab(c, 84, 6, 80, 40, 5, '#ffd34a')
    write(c, `${a}  ${b}`, 124, 26, 29, '#14182a', { side: 'center' })
    write(c, names[1], 172, 26, 25, '#fff', { wide: 52 })
    write(c, time, 283, 26, 25, '#ffd34a', { side: 'center' })
  })
  const chat = hud.talk('Messi, again and again', 18)
  const tag = hud.plate([230, 40], [1, -1], [22, 20], (c, who: string) => { slab(c, 0, 2, 228, 36, 6, '#0c111d'); c.fillStyle = '#ffd34a'; c.fillRect(0, 2, 5, 36); write(c, who, 116, 21, 22, '#fff', { side: 'center', wide: 210 }) })

  // the little pitch at the foot of the picture, with everybody on it
  const radar = hud.plate([212, 126], [0, -1], [0, 14], (c) => {
    slab(c, 0, 0, 212, 126, 8, 'rgba(8,20,14,.62)')
    c.strokeStyle = 'rgba(255,255,255,.5)'
    c.lineWidth = 2
    c.strokeRect(8, 8, 196, 110)
    c.beginPath(); c.moveTo(106, 8); c.lineTo(106, 118); c.moveTo(122, 63); c.arc(106, 63, 16, 0, 7); c.stroke()
    const dot = (x: number, z: number, r: number, ink: string) => { c.fillStyle = ink; c.beginPath(); c.arc(106 + (clamp(x, -L, L) / L) * 98, 63 + (clamp(z, -W, W) / W) * 55, r, 0, 7); c.fill() }
    for (const m of men) dot(m.x, m.z, 4.6, m.team ? '#ffffff' : '#4f86ff')
    dot(b.at.x, b.at.z, 4, '#ffcf3a')
  }, true)

  // ---- the match
  const b = { at: new Vector3(0, 0.11, 0), way: new Vector3(), to: 0 }
  let holder: Man | null = null
  let [time, minute, hold, cheer, sitting] = [0, 71, 0, 0, false]
  const goals: [number, number] = [2, 1]
  const tally: [number, number] = [0, 0]
  const view = new Vector3()
  const report = () => (sitting ? board(tally, ['YOU', 'GK'], `${tally[0] + tally[1]} / 5`) : board(goals, ['BAR', 'MAD'], `${Math.floor(minute)}'`))
  report(); tag('10  Nishit')
  let told = 0
  const kickoff = (team: number) => {
    for (const m of men) Object.assign(m, { x: m.home[0] - (m.team ? -1 : 1) * 3, z: m.home[1], vx: 0, vz: 0, dive: 0, kick: 0 })
    holder = men[team * 11 + 9]
    holder.x = holder.z = 0
    b.at.set(0, 0.11, 0)
    hold = 0.7
  }
  kickoff(0)
  const pass = (m: Man) => {
    const ahead = m.team ? -1 : 1
    const mates = men.filter((o) => o.team === m.team && o !== m && men.indexOf(o) % 11 && Math.hypot(o.x - m.x, o.z - m.z) < 32)
    const best = mates.sort((p, q) => (q.x - p.x) * ahead + (Math.random() - 0.5) * 26)[0]
    if (!best) return
    const far = Math.hypot(best.x - m.x, best.z - m.z)
    const t = far / 17
    b.way.set((best.x + best.vx * t - m.x) / t, far > 22 ? 4.9 * t : 0.4, (best.z + best.vz * t - m.z) / t).multiplyScalar(1.12)
    b.to = men.indexOf(best)
    m.kick = 0.01
    holder = null
  }
  const strike = (m: Man) => {
    const goal = m.team ? -L : L
    const t = Math.abs(goal - m.x) / 25
    b.way.set((goal - m.x) / t, (1.4 + Math.random() * 0.8) / t + 4.9 * t, ((Math.random() - 0.5) * 8.2 - m.z) / t)
    b.to = m.team ? 0 : 11
    m.kick = 0.01
    holder = null
    const keeper = men[b.to]
    keeper.side = Math.sign(b.way.z) * (keeper.team ? -1 : 1) || 1
    keeper.dive = 0.01
  }
  const run = (m: Man, x: number, z: number, top: number, dt: number) => {
    const [dx, dz] = [x - m.x, z - m.z]
    const d = Math.hypot(dx, dz) || 1
    const want = Math.min(top, d * 1.8)
    m.vx += ((dx / d) * want - m.vx) * chase(dt, 4)
    m.vz += ((dz / d) * want - m.vz) * chase(dt, 4)
    m.x += m.vx * dt
    m.z += m.vz * dt
  }
  const match = (dt: number) => {
    minute = Math.min(90, minute + dt / 6)
    if (minute >= 90) { minute = 1; goals[0] = goals[1] = 0; kickoff(0) }
    if (Math.floor(minute) !== Math.floor(minute - dt / 6)) report()
    const chaser = !holder && b.to >= 0 ? men[b.to] : null
    const hunters = [0, 1].map((t) => men.filter((m, i) => m.team === t && i % 11).sort((p, q) => Math.hypot(p.x - b.at.x, p.z - b.at.z) - Math.hypot(q.x - b.at.x, q.z - b.at.z))[0])
    const ours = holder?.team ?? chaser?.team ?? 0
    men.forEach((m, i) => {
      const ahead = m.team ? -1 : 1
      if (i % 11 === 0) { if (!m.dive) run(m, m.home[0] + ahead * (1 + Math.max(0, b.at.x * ahead + 10) * 0.12), clamp(b.at.z * 0.16, -3, 3), 4, dt) } else if (cheer > 0 && m.team === ours) run(m, ahead * 44, 26 + (i % 5), 7, dt)
      else if (m === holder) run(m, m.x + ahead * 9, m.z + Math.sin(time * 0.9 + i) * 6 - m.z * 0.16, 6.4, dt)
      else if (m === chaser) run(m, b.at.x + b.way.x * 0.25, b.at.z + b.way.z * 0.25, 7.6, dt)
      else if (m === hunters[m.team] && m.team !== ours) run(m, b.at.x, b.at.z, 6.5, dt)
      else run(m, clamp(m.home[0] + b.at.x * 0.62 + (m.team === ours ? ahead * 9 : 0), -45, 45), m.home[1] * 0.92 + b.at.z * 0.26 + Math.sin(time * 0.4 + i * 1.7) * 3, 6, dt)
    })
    if (cheer > 0 && (cheer -= dt) <= 0) kickoff(1 - ours)
    if (holder) {
      const h = holder
      const v = Math.hypot(h.vx, h.vz) || 1
      b.at.set(h.x + (h.vx / v) * 0.55, 0.115, h.z + (h.vz / v) * 0.55)
      b.way.set(h.vx, 0, h.vz)
      hold -= dt
      const thief = hunters[1 - h.team]
      if (Math.abs((h.team ? -L : L) - h.x) < 19 && Math.abs(h.z) < 17 && hold < 0.4) strike(h)
      else if (hold <= 0) pass(h)
      else if (thief && Math.hypot(thief.x - h.x, thief.z - h.z) < 0.95 && Math.random() < dt * 1.1) { holder = thief; hold = 0.9 }
    } else {
      b.at.addScaledVector(b.way, dt)
      b.way.y -= 9.8 * dt
      if (b.at.y < 0.115) { b.at.y = 0.115; b.way.y = Math.abs(b.way.y) > 1.2 ? -b.way.y * 0.45 : 0; b.way.x *= 1 - dt * 0.6; b.way.z *= 1 - dt * 0.6 }
      if (cheer <= 0) {
        if (Math.abs(b.at.x) > L) {
          if (Math.abs(b.at.z) < 3.6 && b.at.y < 2.4) { cheer = 3.2; goals[b.at.x > 0 ? 0 : 1]++; report(); b.way.multiplyScalar(0.1); b.to = b.at.x > 0 ? 9 : 20 } else { holder = men[b.at.x > 0 ? 11 : 0]; holder.x = Math.sign(b.at.x) * (L - 5); hold = 1.1 }
        } else {
          if (Math.abs(b.at.z) > W) { b.at.z = Math.sign(b.at.z) * W; b.way.set(0, 0, 0) }
          const near = men.filter((_, i) => i === b.to || i % 11).sort((p, q) => Math.hypot(p.x - b.at.x, p.z - b.at.z) - Math.hypot(q.x - b.at.x, q.z - b.at.z))[0]
          if (b.at.y < 1.2 && Math.hypot(near.x - b.at.x, near.z - b.at.z) < 0.85 && !near.kick) { holder = near; hold = 0.7 + Math.random() * 1.6 }
        }
      } else if (Math.abs(b.at.x) > L + 1.7) { b.at.x = Math.sign(b.at.x) * (L + 1.7); b.way.x = b.way.z = 0 }
    }
    view.lerp(new Vector3(b.at.x, 0, b.at.z), chase(dt, 1.5))
    camera.position.set(view.x * 0.85, 18, 62)
    camera.lookAt(view.x * 0.94, 0, view.z * 0.4 - 3)
    const on = holder ?? men[b.to]
    arrow.position.set(on.x, 2.45, on.z)
    if (time - told > 0.2) { told = time; radar() }
  }

  // ---- penalties, at the goal the sun shines on
  const SPOT = L - 11
  const shot = { on: false, t: 0, to: new Vector3(), out: '' as '' | 'goal' | 'saved' | 'wide' }
  const ready = () => {
    men.forEach((m, i) => Object.assign(m, { x: i === KEEPER ? L - 0.4 : i === TEN ? SPOT - 3.4 : L - 21 - (i % 7) * 1.7, z: i === KEEPER ? 0 : i === TEN ? -1.7 : (i < 11 ? -1 : 1) * (12 + (i % 11) * 1.3), vx: 0, vz: 0, kick: 0, dive: 0, face: i === KEEPER ? -Math.PI / 2 : Math.PI / 2 }))
    b.at.set(SPOT, 0.115, 0)
    b.way.set(0, 0, 0)
    Object.assign(shot, { on: false, t: 0, out: '' })
  }
  const penalties = (dt: number, hand?: Vector2) => {
    const [ten, keeper] = [men[TEN], men[KEEPER]]
    if (!shot.on) {
      keeper.z = Math.sin(time * 1.7) * 0.5
      keeper.vz = Math.cos(time * 1.7) * 0.85
    } else {
      shot.t += dt
      const t = shot.t
      if (t < 0.42) { ten.vx = 6.5; ten.vz = 2.4; ten.x += dt * 6.8; ten.z += dt * 2.9 } else { ten.vx *= 1 - dt * 5; ten.vz *= 1 - dt * 5; if (!ten.kick && t < 0.5) { ten.kick = 0.05; thump() } }
      const fly = (t - 0.46) / 0.62
      if (fly > 0 && fly < 1) {
        b.at.lerpVectors(place.set(SPOT, 0.115, 0), shot.to, fly)
        b.at.y += Math.sin(fly * Math.PI) * 0.55
        ball.rotation.z -= dt * 16
      }
      if (fly > 0.18) { keeper.dive = Math.min(1, keeper.dive + dt * 2.3); keeper.z += (keeper.home[1] - keeper.z) * chase(dt, 5) }
      if (fly >= 1 && !shot.out) {
        const [y, z] = [shot.to.y, shot.to.z]
        const inside = Math.abs(z) < 3.6 && y < 2.4
        const near = Math.hypot(z - (keeper.z - keeper.side * -1.15), y - 0.95) < 0.95 || Math.hypot(z - keeper.z, y - 1.1) < 0.7
        shot.out = !inside ? 'wide' : near ? 'saved' : 'goal'
        if (shot.out === 'goal') { tally[0]++; roar() } else tally[1]++
        const list = said[shot.out]
        chat.say(shot.out === 'wide' ? list[y > 2.4 ? 0 : 1] : shot.out === 'goal' && y > 1.6 && Math.abs(z) > 2.4 ? list[0] : list[(shot.out === 'goal' ? 1 : 0) + Math.floor(Math.random() * (list.length - (shot.out === 'goal' ? 1 : 0)))])
        report()
        b.way.set(shot.out === 'saved' ? -5 : shot.out === 'goal' ? 3 : 14, shot.out === 'saved' ? 2 : 0, shot.out === 'saved' ? Math.sign(z || 1) * 4 : 0)
      }
      if (fly >= 1) {
        b.way.y -= 9.8 * dt
        b.at.addScaledVector(b.way, dt)
        if (b.at.y < 0.115) { b.at.y = 0.115; b.way.y *= -0.4 }
        if (shot.out === 'goal' && b.at.x > L + 1.5) { b.at.x = L + 1.5; b.way.x = 0 }
      }
      if (t > 2.9) { if (tally[0] + tally[1] >= 5) { chat.say(tally[0] > 2 ? 'you win the cup. I want a rematch' : 'the keeper wins. Once more?'); tally[0] = tally[1] = 0; report() } ready() }
    }
    camera.position.set(L - 21.5, 2.3, 2.1)
    camera.lookAt(L, 1.35 + (hand?.y ?? 0) * 0.35, (hand?.x ?? 0) * 0.5)
  }

  const [ways, met] = [new Vector3(), new Vector3()]
  return {
    scene,
    camera,
    fit: hud.fit,
    sit(down) {
      sitting = down
      camera.fov = down ? 34 : FAR
      radar.mesh.visible = arrow.visible = !down
      camera.updateProjectionMatrix()
      hud.fit()
      if (down) { tally[0] = tally[1] = 0; ready(); chat.say(said.start); for (const name of ['kick', 'cheer'] as const) fetched(name).catch(() => {}) } else { kickoff(0); view.set(0, 0, 0) }
      report()
      tag(down ? 'Pick a corner' : '10  Nishit')
    },
    press(at) {
      if (shot.on) return
      // where the line of sight goes through the mouth of the goal
      ways.set(at.x, at.y, 0.5).unproject(camera).sub(camera.position)
      met.copy(camera.position).addScaledVector(ways, (L + 0.2 - camera.position.x) / ways.x)
      shot.on = true
      shot.t = 0
      shot.to.set(L + 0.2, clamp(met.y, 0.12, 5), clamp(met.z, -8, 8))
      // he guesses: mostly the right side, never quite the corner
      const keeper = men[KEEPER]
      const right = Math.random() < 0.62
      const side = (Math.abs(shot.to.z) < 0.7 ? (Math.random() < 0.5 ? 1 : -1) : Math.sign(shot.to.z)) * (right ? 1 : -1)
      keeper.side = side
      keeper.home[1] = side * Math.min(1.75, Math.abs(shot.to.z) * 0.62)
    },
    frame(dt, hand) {
      time += dt
      chat.pass(dt, sitting)
      if (sitting) penalties(dt, hand)
      else match(dt)
      for (const m of men) {
        const v = Math.hypot(m.vx, m.vz)
        m.step += v * dt * 1.75
        if (v > 0.6 && !(sitting && m === men[KEEPER])) { const to = Math.atan2(m.vx, m.vz); m.face += (((to - m.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * chase(dt, 9) } else if (!sitting) m.face += (((Math.atan2(b.at.x - m.x, b.at.z - m.z) - m.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * chase(dt, 5)
        if (m.kick) { m.kick += dt * 3.2; if (m.kick >= 1) m.kick = 0 }
        if (!sitting && m.dive) { m.dive += dt * 1.6; if (m.dive > 2) m.dive = 0 }
        pose(m)
      }
      spot.needsUpdate = look.needsUpdate = low.needsUpdate = true
      ball.position.copy(b.at)
      if (!sitting) { ball.rotation.z -= (b.way.x * dt) / 0.115; ball.rotation.x += (b.way.z * dt) / 0.115 }
      spotted.position.set(b.at.x - LEAN[0] * b.at.y, 0.025, b.at.z - LEAN[1] * b.at.y)
      led.uniforms.crop.value[2] = (time * 0.012) % 1
      crowd.uniforms.crop.value[3] = cheer > 0 || shot.out === 'goal' ? Math.abs(Math.sin(time * 9)) * 0.03 : 0
    },
  }
}
