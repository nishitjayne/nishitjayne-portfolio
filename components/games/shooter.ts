/** The two games on the desk. While nobody sits there they play by themselves; whoever sits down points and presses. The other team are bugs. */
import { Euler, Group, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, Vector2, Vector3, type Sprite } from 'three'
import { halo, under } from '../scene/bits.ts'
import type { Point } from '../scene/kit.ts'
import { print } from '../scene/print.ts'
import { fetched, shot } from '../street/sound.ts'
import { clock, glass, slab, world, write, type Game, type Pen, type Shapes } from './glass.ts'

/** How large one of the wooden boards is. */
const BOARD: [number, number] = [0.92, 1.84]
const chase = (dt: number, k: number) => 1 - Math.exp(-dt * k)
const ease = (t: number) => t * t * (3 - 2 * t)

type Style = {
  place: 'town' | 'square'
  gun: 'rifle' | 'carbine'
  sky: [string, number]
  hold: Point
  muzzle: Point
  flash: string
  /** where somebody shows up, how far away they hide until then, and which way they look */
  spots: { at: Point; from: Point }[]
  bugs: string[]
  /** what is written when somebody sits down, after a few hits, and when time is up */
  said: { start: string; well: string; won: string; lost: string }
  ink: { us: string; them: string; aim: string; mine: string }
  shots: number
}

export const TOWN: Style = {
  place: 'town', gun: 'rifle', sky: ['#b9cbe0', 0.6], hold: [0.21, -0.2, -0.42], muzzle: [0, 0.005, -0.74], flash: '#ffc46a', shots: 30,
  spots: [{ at: [0.45, 0, -10.6], from: [1.3, 0, -0.3] }, { at: [3.2, 0, -11.9], from: [0, -1.7, 0] }, { at: [-1.5, 0, -13.6], from: [0, -1.7, 0] }, { at: [-1.3, 0, -20.2], from: [1.9, 0, 0] }, { at: [-4.1, 0, -14.7], from: [0, -1.7, 0] }, { at: [6.4, 1.25, -8.2], from: [0, -1.7, 0] }, { at: [3.6, 4.55, -19.7], from: [0, -1.7, 0] }],
  bugs: ['null pointer', 'merge conflict', 'typo', 'off by one', 'undefined', 'scope creep', 'race condition'],
  said: { start: 'the seat is yours. Get the bugs!', well: 'not bad. I started when I was five', won: 'gg. One more round, then I push', lost: 'the bugs win. Happens in code too' },
  ink: { us: '#8fc3f2', them: '#f0c56a', aim: '#4dff7a', mine: '#e0403a' },
}
export const SQUARE: Style = {
  place: 'square', gun: 'carbine', sky: ['#b8dbe4', 0.66], hold: [0.21, -0.19, -0.44], muzzle: [0, 0.012, -0.66], flash: '#8ff5ea', shots: 25,
  spots: [{ at: [0.75, 0, -11.3], from: [1.7, 0, 0] }, { at: [-2.2, 0, -14.2], from: [0, -1.5, 0] }, { at: [0.45, 0, -16], from: [0, -1.5, 0] }, { at: [-4.7, 0, -10], from: [-2, 0, 0] }, { at: [1, 0, -20.6], from: [2.4, 0, 0] }, { at: [6.9, 2.1, -14.4], from: [2.6, 0, 0] }],
  bugs: ['404', 'memory leak', 'hotfix', 'legacy code', 'IE 11', 'deadline', 'infinite loop'],
  said: { start: 'hold the site. The bugs are coming', well: 'clean. You have done this before', won: 'gg. Same team next time?', lost: 'they planted it. In production, too' },
  ink: { us: '#5ee0c8', them: '#ff6a70', aim: '#7dfcf0', mine: '#1f8f83' },
}

/** One of the wooden boards that pop up in the town: a masked man with a target on his vest, painted by hand. */
const painted = () => print(256, 512, (c, w) => {
  const both = (draw: () => void) => { draw(); c.save(); c.translate(w, 0); c.scale(-1, 1); draw(); c.restore() }
  const body = new Path2D('M128 22 C164 22 176 54 172 88 C170 108 162 122 152 130 L156 146 C196 152 226 166 234 204 C242 246 240 300 232 336 L206 334 L200 300 L196 512 L60 512 L56 300 L50 334 L24 336 C16 300 14 246 22 204 C30 166 60 152 100 146 L104 130 C94 122 86 108 84 88 C80 54 92 22 128 22 Z')
  c.fillStyle = '#e8c48a'; c.fill(body); c.save(); c.clip(body)
  c.fillStyle = '#6b5638'; c.fillRect(0, 140, w, 240) // the jacket
  c.fillStyle = '#4c4130'; c.fillRect(0, 372, w, 140)
  both(() => { c.fillStyle = '#5d4a30'; c.fillRect(0, 150, 58, 200) })
  c.fillStyle = '#2b2d30'; c.fillRect(74, 158, 108, 176) // the vest
  for (const x of [80, 112, 144]) { c.fillStyle = '#3d4044'; c.fillRect(x, 276, 30, 48); c.fillStyle = '#23252a'; c.fillRect(x, 276, 30, 9) }
  c.fillStyle = '#1b1c20'; c.fillRect(76, 0, 104, 134) // the mask, and the eyes in it
  c.fillStyle = '#d9a273'; c.beginPath(); c.roundRect(94, 62, 68, 24, 11); c.fill()
  both(() => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(112, 74, 8, 5, 0, 0, 7); c.fill(); c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(114, 74, 4, 0, 7); c.fill(); c.strokeStyle = '#1b1c20'; c.lineWidth = 5; c.beginPath(); c.moveTo(98, 60); c.lineTo(122, 67); c.stroke() })
  for (const [r, ink] of [[36, '#f3ead6'], [28, '#c8372d'], [18, '#f3ead6'], [9, '#c8372d']] as const) { c.fillStyle = ink; c.beginPath(); c.arc(128, 214, r, 0, 7); c.fill() }
  c.restore()
  c.strokeStyle = '#8a6236'; c.lineWidth = 7; c.stroke(body)
})

/** Signs a game writes in: a cross, a shield, a bullet and a skull are only strokes. */
const heart = (c: Pen, x: number, y: number, s: number, ink: string) => { c.fillStyle = ink; c.fillRect(x - s / 6, y - s / 2, s / 3, s); c.fillRect(x - s / 2, y - s / 6, s, s / 3) }
const shield = (c: Pen, x: number, y: number, s: number, ink: string) => { c.fillStyle = ink; c.beginPath(); c.moveTo(x, y - s / 2); c.lineTo(x + s * 0.42, y - s * 0.32); c.quadraticCurveTo(x + s * 0.42, y + s * 0.26, x, y + s / 2); c.quadraticCurveTo(x - s * 0.42, y + s * 0.26, x - s * 0.42, y - s * 0.32); c.fill() }
const gunsign = (c: Pen, x: number, y: number, ink: string) => { c.fillStyle = ink; for (const [a, b, w, h] of [[0, 0, 30, 6], [28, 1, 20, 3], [2, 5, 7, 9], [16, 5, 6, 12], [-9, 0, 10, 8]]) c.fillRect(x + 9 + a, y - 5 + b, w, h) }

export function shooter(style: Style, shapes: Shapes): Game {
  const { ink, said, spots, shots } = style
  const { still, moving } = world(...style.sky)
  const scene = new Scene()
  const camera = new PerspectiveCamera(54, 16 / 9, 0.02, 400)
  camera.rotation.order = 'YXZ'
  const walls = new Mesh(shapes[style.place].geometry, still)
  const gun = new Group()
  gun.add(new Mesh(shapes[style.gun].geometry, moving()))
  const fire = halo(style.muzzle, style.flash, 0.5, 1.4)
  gun.add(fire)
  camera.add(gun)
  scene.add(walls, camera)
  // dust and sparks, taken in turns
  const bits: (Sprite & { way?: Vector3; age?: number })[] = Array.from({ length: 14 }, () => { const s = halo([0, -9, 0], style.place === 'town' ? '#ffe2ae' : '#9ffcf2', 0.3, 0.7); s.visible = false; scene.add(s); return s })
  let next = 0
  const spark = (at: Vector3, n: number, wild: number) => { for (let i = 0; i < n; i++) { const b = bits[next++ % bits.length]; b.position.copy(at); b.age = 0; b.way = new Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.3).multiplyScalar(wild); b.visible = true } }

  // whoever shows up: a board in the town, a robot in the square
  const wood = style.place === 'town' ? moving({ picture: painted(), tinted: false, cut: true }) : undefined
  const foes = [0, 1, 2].map(() => {
    const one = new Group()
    if (wood) one.add(new Mesh(new PlaneGeometry(...BOARD).translate(0, BOARD[1] / 2, 0), wood))
    else { one.add(new Mesh(shapes.robot.geometry, moving())); const dark = under(1, 0.9); dark.position.y = 0.01; one.add(dark) }
    scene.add(one)
    return Object.assign(one, { spot: -1, out: 0, age: 0, stay: 0, down: 0 })
  })

  const hud = glass(camera)
  const top = hud.plate([420, 58], [0, 1], [0, 12], (c, left: number, us: number, them: number, who: string) => {
    slab(c, 156, 2, 108, 52, 7, 'rgba(8,12,20,.72)')
    write(c, clock(left), 210, 28, 33, left < 10 ? '#ff5a4d' : '#fff', { side: 'center' })
    slab(c, 2, 8, 150, 40, 6, 'rgba(8,12,20,.6)')
    slab(c, 268, 8, 150, 40, 6, 'rgba(8,12,20,.6)')
    write(c, who, 14, 28, 23, '#fff', { wide: 78 })
    write(c, String(us), 142, 28, 31, ink.us, { side: 'right' })
    write(c, String(them), 278, 28, 31, ink.them)
    write(c, 'bugs', 406, 28, 23, '#fff', { side: 'right' })
  })
  const feed = hud.plate([330, 120], [1, 1], [16, 78], (c, rows: { who: string; bug: string }[]) => rows.forEach(({ who, bug }, i) => {
    c.font = '700 21px sans-serif'
    const y = i * 40
    c.save()
    c.globalAlpha = 0
    const [a, b] = [write(c, who, 0, 0, 21, '#fff'), write(c, bug, 0, 0, 21, '#fff')]
    c.restore()
    const w = a + b + 96
    slab(c, 328 - w, y + 2, w, 34, 5, 'rgba(8,12,20,.74)')
    c.strokeStyle = ink.mine
    c.lineWidth = 2.5
    c.beginPath(); c.roundRect(328 - w, y + 3, w - 1, 32, 5); c.stroke()
    write(c, who, 340 - w, y + 19, 21, ink.us)
    gunsign(c, 340 - w + a + 10, y + 20, '#fff')
    write(c, bug, 340 - w + a + 72, y + 19, 21, ink.them)
  }))
  const chat = hud.talk(said.well, 96)
  const arms = hud.plate([230, 62], [1, -1], [18, 14], (c, left: number) => {
    slab(c, 0, 4, 228, 54, 8, 'rgba(8,12,20,.6)')
    write(c, String(left), 104, 32, 44, left < 8 ? '#ff6a4d' : '#fff', { side: 'right' })
    write(c, `/ ${shots * 3}`, 116, 36, 25, 'rgba(255,255,255,.75)')
    gunsign(c, 174, 31, 'rgba(255,255,255,.85)')
  })
  hud.plate([300, 62], style.place === 'town' ? [-1, -1] : [0, -1], style.place === 'town' ? [18, 14] : [0, 14], (c) => {
    slab(c, 0, 4, 298, 54, 8, 'rgba(8,12,20,.6)')
    heart(c, 30, 31, 25, ink.us)
    write(c, '100', 54, 32, 38, '#fff')
    shield(c, 172, 31, 27, ink.us)
    write(c, '50', 194, 32, 38, '#fff')
  }, true)()
  hud.plate([168, 132], [-1, 1], [18, 14], (c) => {
    slab(c, 0, 0, 168, 132, 10, 'rgba(8,12,20,.6)')
    c.fillStyle = style.place === 'town' ? '#b99a66' : '#9fb4b2'
    for (const [x, y, w, h] of style.place === 'town' ? [[66, 14, 34, 104], [30, 20, 50, 22], [100, 44, 42, 40], [22, 42, 18, 60], [40, 86, 40, 18]] : [[60, 24, 46, 94], [106, 30, 44, 52], [22, 58, 38, 22], [16, 58, 16, 54], [74, 10, 20, 20]]) c.fillRect(x, y, w, h)
    c.fillStyle = ink.us; c.beginPath(); c.moveTo(84, 86); c.lineTo(92, 104); c.lineTo(84, 99); c.lineTo(76, 104); c.fill()
    for (const [x, y] of [[118, 58], [82, 32]]) { c.fillStyle = ink.them; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill() }
  }, true)()
  const cross = hud.plate([64, 64], [0, 0], [0, 0], (c) => { for (const [x, y, w, h] of [[30, 8, 4, 15], [30, 41, 4, 15], [8, 30, 15, 4], [41, 30, 15, 4]]) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = ink.aim; c.fillRect(x, y, w, h) } })
  cross()

  // ---- the round
  const ray = new Raycaster()
  const aim = new Vector2() // where the middle of the view looks: to the side and up
  const at = new Vector3()
  const list: { who: string; bug: string }[] = [{ who: 'nishit', bug: style.bugs[0] }]
  let [time, wait, left, us, them, ammo, kick, burst, loading, hits, over] = [Math.random() * 9, 0.4, 68, 9, 4, shots, 0, 0, 0, 0, 0]
  let mine = false
  const name = () => (mine ? 'you' : 'nishit')
  const score = () => top(left, us, them, name())
  score(); feed(list); arms(ammo)

  const shown = () => foes.filter((f) => f.spot >= 0 && !f.down && f.out > 0.55)
  /** The middle of somebody, a little above the belt. */
  const chest = (f: (typeof foes)[number]) => at.set(f.position.x, f.position.y + 1.32, f.position.z)
  const drop = (f: (typeof foes)[number]) => {
    f.down = 0.001
    us++
    list.push({ who: name(), bug: style.bugs[Math.floor(Math.random() * style.bugs.length)] })
    if (list.length > 3) list.shift()
    feed(list)
    score()
    spark(chest(f).clone(), 6, 3.4)
    if (mine && ++hits === 5) chat.say(said.well)
  }
  /** One shot at a spot of the picture. Aimed roughly is good enough. */
  const shoot = (spot: Vector2) => {
    if (loading > 0 || over > 0) return
    if (!ammo) { loading = 1.5; return }
    arms(--ammo)
    kick = 1
    if (mine) shot()
    fire.material.rotation = Math.random() * 6
    ray.setFromCamera(spot, camera)
    const met = shown().filter((f) => { const c = chest(f); const near = ray.ray.distanceToPoint(c); return near < 0.52 || ray.ray.distanceToPoint(c.setY(c.y + 0.38)) < 0.3 }).sort((a, b) => b.position.z - a.position.z)[0]
    if (met) return drop(met)
    const wall = ray.intersectObject(walls)[0]
    if (wall) spark(wall.point.addScaledVector(ray.ray.direction, -0.05), 2, 0.9)
  }

  return {
    scene,
    camera,
    fit: hud.fit,
    press: shoot,
    sit(down) {
      mine = down
      ;[left, us, them, hits, ammo, loading, over, wait] = down ? [40, 0, 0, 0, shots, 0, 0, 0.7] : [68, 9, 4, 0, shots, 0, 0, 0.7]
      for (const f of foes) f.spot = -1
      if (down) { chat.say(said.start); fetched('shot').catch(() => {}) }
      score()
      arms(ammo)
    },
    frame(dt, hand) {
      time += dt
      chat.pass(dt, mine)
      const second = Math.ceil(left)
      if (over > 0) { over -= dt; if (over <= 0) { left = mine ? 40 : 90; us = them = hits = 0; score() } } else {
        left = Math.max(0, left - dt)
        if (!left) { over = 3.4; if (mine) chat.say(us > them ? said.won : said.lost); for (const f of foes) if (f.spot >= 0 && !f.down) f.stay = 0 }
        if (Math.ceil(left) !== second) score()
      }

      // somebody new shows up as soon as there is room
      wait -= dt
      if (wait <= 0 && over <= 0) {
        const f = foes.find((f) => f.spot < 0)
        const free = spots.map((_, i) => i).filter((i) => !foes.some((f) => f.spot === i))
        if (f) Object.assign(f, { spot: free[Math.floor(Math.random() * free.length)], out: 0, age: 0, down: 0, stay: mine ? 1.7 + Math.random() * 0.8 : 3 })
        wait = mine ? 0.55 + Math.random() * 0.5 : 0.9
      }
      for (const f of foes) {
        f.visible = f.spot >= 0
        if (f.spot < 0) continue
        f.age += dt
        const { at: [x, y, z], from } = spots[f.spot]
        const goal = f.age < f.stay || f.down ? 1 : 0
        f.out += Math.sign(goal - f.out) * Math.min(Math.abs(goal - f.out), dt * 4.5)
        if (f.down) f.down += dt * 2.6
        const hid = 1 - ease(f.out)
        f.position.set(x + from[0] * hid, y + from[1] * hid, z + from[2] * hid)
        f.rotation.set(wood ? -ease(Math.min(1, f.down)) * 1.5 : 0, Math.atan2(camera.position.x - x, camera.position.z - z), wood ? 0 : Math.sin(time * 5 + f.spot) * 0.03)
        f.scale.setScalar(!wood && f.down ? Math.max(0.01, 1 - ease(Math.min(1, f.down * 1.4))) : 1)
        if (f.down > 1.1 || (!goal && f.out <= 0)) { if (!f.down) { them++; score() } f.spot = -1 }
      }

      // the view: it follows the hand a little, or looks for the next one by itself
      camera.position.set(Math.sin(time * 0.23) * (mine ? 0.12 : 0.8), 1.65 + Math.sin(time * 5.2) * (mine ? 0 : 0.012), mine ? 0.2 : -0.9 + Math.sin(time * 0.17) * 1.1)
      if (hand) aim.lerp(new Vector2(-hand.x * 0.2, hand.y * 0.09), chase(dt, 9))
      else {
        const f = shown()[0]
        if (f) {
          chest(f).sub(camera.position)
          const [yaw, pitch] = [Math.atan2(-at.x, -at.z), Math.atan2(at.y, Math.hypot(at.x, at.z))]
          aim.x += (yaw - aim.x) * chase(dt, 7)
          aim.y += (pitch - aim.y) * chase(dt, 7)
          burst += dt
          if (Math.hypot(yaw - aim.x, pitch - aim.y) < 0.02 && burst > 0.35) { burst = 0; shoot(new Vector2()) }
        } else aim.lerp(new Vector2(Math.sin(time * 0.5) * 0.12, 0.02), chase(dt, 1.6))
      }
      camera.rotation.set(aim.y + kick * 0.004, aim.x, 0)
      if (loading > 0 && (loading -= dt) <= 0) arms((ammo = shots))
      const spot = hand ?? new Vector2()
      hud.point(cross.mesh, spot)

      // the gun swings after the hand, jumps with a shot and dips while it is loaded again
      kick = Math.max(0, kick - dt * 9)
      const dip = loading > 0 ? Math.sin(Math.PI * Math.min(1, loading / 1.5)) : 0
      const [x, y, z] = style.hold
      gun.position.set(x + spot.x * 0.05 + Math.sin(time * 1.3) * 0.003, y + spot.y * 0.03 + Math.sin(time * 2.6) * 0.003 - dip * 0.16, z + kick * 0.035)
      gun.rotation.copy(new Euler(0.03 + spot.y * 0.22 + kick * 0.05 - dip * 0.5, 0.1 - spot.x * 0.34, dip * 0.5))
      fire.visible = kick > 0.62
      for (const b of bits) if (b.visible && b.way) {
        b.age! += dt
        b.way.y -= dt * 5
        b.position.addScaledVector(b.way, dt)
        b.scale.setScalar(0.3 * (1 - b.age! / 0.6))
        if (b.age! > 0.55) b.visible = false
      }
    },
  }
}
