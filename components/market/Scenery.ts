/** The stall market on show: a walk past six stalls, each with something to press. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, Mesh, PerspectiveCamera, PlaneGeometry, Points, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector3 } from 'three'
import { stalls } from '@/lib/projects'
import { bit, halo, hit, kit, PAINTED, sheet, swatches, turns } from '../scene/bits.ts'
import { built } from '../scene/built.ts'
import { random, type Point } from '../scene/kit.ts'
import { LAMP, rod, tube, WARM } from '../scene/parts.ts'
import { letters, painted, print } from '../scene/print.ts'
import { air, soft } from '../scene/soft.ts'
import type { Frame, Make, Thing } from '../scene/stage.ts'
import { cat, CHARCOAL, fetchCat, fur, idle, SIT } from '../scene/cat.ts'
import { along, APART, arrive, leave, LENGTH } from './plan.ts'
import { paints, PICTURE } from './set.ts'

type Goods = { stand: Group; frame?: (f: Frame) => void }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const chase = (dt: number, k: number) => 1 - Math.exp(-dt * k)
/** The two lamps of a stall, for the things in it that move. They stand in the stall's own place, so they are moved along. */
const lit = (i: number) => [[[i * APART - 1.85, 3.42, 0.2], WARM, 13], [[i * APART + 0.6, 3.6, 1.6], LAMP, 12]] as [Point, string, number][]

const paper = (w: number, h: number, draw: (c: CanvasRenderingContext2D, write: (text: string, x: number, y: number, size: number, ink: string, weight?: number) => void) => void) =>
  print(w, h, (c) => { c.textAlign = 'center'; draw(c, (text, x, y, size, ink, weight = 800) => { c.font = `${weight} ${size}px ${letters()}`; c.fillStyle = ink; c.fillText(text, x, y) }) })

/** Knowledge Bounty: three posters on the board. Ring the bell and a coin jumps. */
function bounty(things: Thing[]): Goods {
  const stand = new Group()
  const text = paper(768, 512, (c, write) => {
    const posters: [number, number, number, number, string, string[], string][] = [[0, 0, 512, 512, 'WANTED', ['someone who knows', 'why it works on', 'my machine'], '50 points'], [512, 0, 256, 256, 'WANTED', ['a second', 'pair of eyes'], '20 points'], [512, 256, 256, 256, 'CLAIMED', ['thank you,', 'back desk'], '35 points']]
    for (const [x, y, w, h, head, lines, prize] of posters) {
      const s = w / 512
      c.fillStyle = head === 'CLAIMED' ? '#d9e3c3' : '#f1e2bf'
      c.fillRect(x, y, w, h)
      write(head, x + w / 2, y + 118 * s, 104 * s, '#4a2513')
      lines.forEach((l, i) => write(l, x + w / 2, y + (218 + i * 62) * s, 56 * s, '#4a2513', 500))
      c.fillStyle = '#a5303a'
      c.fillRect(x + 60 * s, y + 400 * s, w - 120 * s, 78 * s)
      write(prize, x + w / 2, y + 456 * s, 58 * s, '#fff3df')
    }
  })
  stand.add(new Mesh(sheet([
    { at: [-2.18, 2.42, -1.48], turn: 0.02, size: [1.06, 1.42], view: [0, 0, 2 / 3, 1] },
    { at: [-1.36, 2.86, -1.475], turn: -0.03, size: [0.54, 0.72], view: [2 / 3, 0.5, 1, 1] },
    { at: [-1.36, 1.98, -1.475], turn: 0.02, size: [0.54, 0.72], view: [2 / 3, 0, 1, 0.5] },
  ]), soft({ picture: text, tinted: false, glow: 0.12, both: true, lamps: lit(0) })))
  const coin = new Mesh(kit((k) => { k.put(new CylinderGeometry(0.1, 0.1, 0.02, 20), '#efbd45', { turn: [Math.PI / 2, 0, 0], of: 'metal' }); k.put(new TorusGeometry(0.075, 0.008, 5, 18), '#b87a1f', { at: [0, 0, 0.011], of: 'metal' }) }), soft({ lamps: lit(0) }))
  coin.position.set(-0.7, 1.26, 0.6)
  stand.add(coin)
  let gone = 9
  const say = turns(['Claimed. Nobody else can take it now.', 'Somebody always knows.', 'Fifty points, please.'])
  const bell = hit([-1.35, 1.25, 0.46], [0.6, 0.5, 0.6])
  stand.add(bell)
  things.push({ hit: bell, label: 'Ring for help', tap: () => { gone = 0; return say() } })
  return { stand, frame({ dt }) {
    gone += dt
    const t = Math.min(1, gone / 1.1)
    coin.position.y = 1.26 + Math.sin(t * Math.PI) * 1.0
    coin.rotation.x = t * 18.85
  } }
}

/** Identity Service: the cat's own card. Every press opens one line, and it shuts again by itself. */
function identity(things: Thing[]): Goods {
  const stand = new Group()
  const secret = [['Phone', 'one long meow'], ['Home', 'any warm bonnet'], ['Lives left', 'seven of nine']]
  const card = paper(768, 480, (c, write) => {
    c.fillStyle = '#cfe6cf'
    c.fillRect(0, 0, 768, 480)
    c.fillStyle = '#1f6b4c'
    c.fillRect(0, 0, 768, 84)
    write('Identity card', 384, 58, 50, '#f3fff2', 700)
    // the cat, as good as a photo booth gets
    c.fillStyle = '#8fbf9d'
    c.fillRect(36, 120, 220, 268)
    c.fillStyle = '#24262e'
    c.beginPath(); c.ellipse(146, 392, 92, 74, 0, Math.PI, 0); c.fill()
    c.beginPath(); c.ellipse(146, 262, 74, 64, 0, 0, 7); c.fill()
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(146 + s * 70, 250); c.lineTo(146 + s * 62, 164); c.lineTo(146 + s * 14, 206); c.fill(); }
    c.fillStyle = '#ffc04d'
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(146 + s * 30, 256, 15, 17, 0, 0, 7); c.fill() }
    c.fillStyle = '#15161b'
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(146 + s * 30, 256, 5, 14, 0, 0, 7); c.fill() }
    c.textAlign = 'left'
    write('Name', 290, 150, 28, '#2f5b48', 500)
    write('Billi', 290, 196, 48, '#14342a')
    secret.forEach(([what, it], i) => { write(what, 290, 244 + i * 80, 28, '#2f5b48', 500); write(it, 290, 284 + i * 80, 40, '#14342a', 700) })
  })
  const plate = new Group()
  plate.position.set(-1.45, 1.72, 0.42)
  plate.rotation.set(-0.12, 0.16, 0)
  plate.add(new Mesh(new PlaneGeometry(1.6, 1.0), soft({ picture: card, tinted: false, glow: 0.2, lamps: lit(1) })))
  plate.add(new Mesh(kit((k) => { k.box([0, 0, -0.03], [1.66, 1.06, 0.05], '#14342a', {}); k.box([0, -0.56, 0], [1.0, 0.08, 0.3], '#4a3322', { of: 'wood' }) }), soft({ lamps: lit(1) })))
  const bars = secret.map((_, i) => { const m = new Mesh(kit((k) => k.box([0.44, 0, 0], [0.88, 0.1, 0.012], '#1c2b26', { cell: 9 })), soft({ lamps: lit(1) })); m.position.set(-0.2, (240 - 271 - i * 80) / 480, 0.008); plate.add(m); return m })
  const open = [0, 0, 0]
  let next = 0
  stand.add(plate)
  const box = hit([-1.45, 1.72, 0.45], [1.7, 1.2, 0.3])
  stand.add(box)
  things.push({ hit: box, label: 'Ask the card', tap: () => { const i = next++ % 3; open[i] = 3.2; return `${secret[i][0]}: ${secret[i][1]}.` } })
  return { stand, frame({ dt }) {
    bars.forEach((b, i) => { open[i] = Math.max(0, open[i] - dt); b.scale.x += ((open[i] > 0 ? 0.03 : 1) - b.scale.x) * chase(dt, 9) })
  } }
}

/** Face Attendance: a class photo that is ticked off, a webcam that looks at the mouse, and the cat, who is not on the list. */
function faces(things: Thing[]): Goods {
  const stand = new Group()
  const skins = ['#8d5a3b', '#c68c5f', '#6f4630', '#b77a50', '#a5693f', '#d9a77c', '#7d4f35', '#bf8558']
  const photo = paper(720, 816, (c) => {
    c.fillStyle = '#e8dff8'
    c.fillRect(0, 0, 720, 816)
    for (let i = 0; i < 9; i++) {
      const [x, y] = [120 + (i % 3) * 240, 136 + Math.floor(i / 3) * 272]
      c.fillStyle = ['#f3cf7a', '#9fd0c0', '#f2a48c', '#a9c4ef', '#d9b3e6', '#f0b5c4', '#bcd99a', '#f3cf7a', '#9fb0d8'][i]
      c.fillRect(x - 108, y - 122, 216, 248)
      if (i === 7) { // the cat got into the picture
        c.fillStyle = '#24262e'
        c.beginPath(); c.ellipse(x, y + 126, 70, 74, 0, Math.PI, 0); c.fill()
        c.beginPath(); c.ellipse(x, y + 14, 62, 54, 0, 0, 7); c.fill()
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 60, y + 4); c.lineTo(x + s * 54, y - 70); c.lineTo(x + s * 10, y - 34); c.fill() }
        c.fillStyle = '#efe9de'
        c.beginPath(); c.ellipse(x, y + 104, 30, 40, 0, 0, 7); c.fill()
        c.beginPath(); c.moveTo(x, y - 30); c.quadraticCurveTo(x + 10, y + 10, x + 32, y + 40); c.quadraticCurveTo(x, y + 74, x - 32, y + 40); c.quadraticCurveTo(x - 10, y + 10, x, y - 30); c.fill()
        c.fillStyle = '#c98a86'
        c.beginPath(); c.ellipse(x, y + 30, 7, 5, 0, 0, 7); c.fill()
        for (const s of [-1, 1]) for (const [ink, w, h] of [['#b9b548', 13, 13], ['#15161b', 4, 10]] as const) { c.fillStyle = ink; c.beginPath(); c.ellipse(x + s * 28, y + 8, w, h, 0, 0, 7); c.fill() }
        continue
      }
      c.fillStyle = ['#2f6f8f', '#a5303a', '#4d7a4a', '#7c4a78', '#c07a22', '#35527a', '#8a2632', '', '#3f7d5e'][i]
      c.beginPath(); c.ellipse(x, y + 126, 84, 66, 0, Math.PI, 0); c.fill()
      c.fillStyle = skins[i % 8]
      c.fillRect(x - 20, y + 34, 40, 40)
      c.beginPath(); c.ellipse(x, y, 52, 60, 0, 0, 7); c.fill()
      c.fillStyle = ['#1c1716', '#2a1c16', '#14131a', '#3a2418'][i % 4]
      c.beginPath(); c.ellipse(x, y - 22, 58, 48, 0, Math.PI, 0); c.fill()
      if (i % 3 === 1) { c.fillRect(x - 60, y - 26, 20, 92); c.fillRect(x + 40, y - 26, 20, 92) }
      if (i % 4 === 2) { c.beginPath(); c.ellipse(x, y - 76, 24, 22, 0, 0, 7); c.fill() }
      c.fillStyle = '#17161c'
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 19, y + 4, 5, 6.5, 0, 0, 7); c.fill() }
      if (i === 5 || i === 2) { c.strokeStyle = '#17161c'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 20, y + 4, 15, 14, 0, 0, 7); c.stroke() } }
      c.strokeStyle = '#5c2317'; c.lineWidth = 5; c.beginPath(); c.arc(x, y + 20, 16, 0.3, 2.84); c.stroke()
    }
  })
  const [w, h] = [1.78, 2.02]
  const at: Point = [-1.94, 2.42, -1.48]
  const picture = new Mesh(new PlaneGeometry(w, h), soft({ picture: photo, tinted: false, glow: 0.16, lamps: lit(2) }))
  picture.position.set(...at)
  const green = soft({})
  const marks = Array.from({ length: 9 }, (_, i) => {
    const m = new Mesh(kit((k) => { for (const s of [-1, 1]) { k.box([0, s * 0.285, 0], [0.52, 0.022, 0.01], '#57e08c', { of: 'glow', cell: 9 }); k.box([s * 0.25, 0, 0], [0.022, 0.57, 0.01], '#57e08c', { of: 'glow', cell: 9 }) } }), green)
    m.position.set(at[0] - w / 3 + (i % 3) * (w / 3), at[1] + h / 3 - Math.floor(i / 3) * (h / 3), at[2] + 0.02)
    m.visible = false
    return m
  })
  const beam = new Mesh(kit((k) => k.box([0, 0, 0], [w, 0.018, 0.01], '#8dffb4', { of: 'glow', cell: 9 })), green)
  beam.position.set(at[0], at[1], at[2] + 0.03)
  const cam = new Group()
  cam.position.set(-0.72, 1.55, 0.42)
  cam.add(new Mesh(kit((k) => {
    k.put(new SphereGeometry(0.125, 20, 14), '#e9e6f2', {})
    k.put(tube(0.075, 0.07, 20), '#17161c', { at: [0, 0, 0.115], turn: [Math.PI / 2, 0, 0] })
    k.put(new TorusGeometry(0.08, 0.011, 6, 24), '#57e08c', { at: [0, 0, 0.145], of: 'glow' })
    k.put(new SphereGeometry(0.048, 14, 10), '#2b4a86', { at: [0, 0, 0.13], of: 'metal' })
  }), soft({ lamps: lit(2) })))
  const foot = new Mesh(kit((k) => { k.put(tube(0.13, 0.025, 20), '#3a3548', { at: [-0.72, 1.17, 0.42] }); k.put(tube(0.02, 0.28, 8), '#3a3548', { at: [-0.72, 1.32, 0.42], of: 'metal' }) }), soft({ lamps: lit(2) }))
  const { mesh: puss, pose } = cat(CHARCOAL, lit(2), SIT)
  puss.position.set(-1.75, 1.155, 0.42)
  puss.rotation.y = 0.55 - Math.PI / 2
  puss.scale.setScalar(1.35)
  let [look, nod] = [0, 0]
  const boxes: [string, Point, Point, () => string][] = [['Look into the camera', [-0.72, 1.45, 0.45], [0.5, 0.7, 0.5], turns(['Present, sir!', 'No proxy attendance here.', 'Left side is your best side.'])], ['Take the cat’s attendance', [-1.75, 1.5, 0.45], [0.75, 0.85, 0.5], turns(['No face found. Only whiskers.', 'Not enrolled. Still here every day.', 'Meow.'])]]
  for (const [label, a, b, tap] of boxes) { const box = hit(a, b); stand.add(box); things.push({ hit: box, label, tap }) }
  stand.add(picture, ...marks, beam, cam, foot, puss)
  return { stand, frame({ time, dt, mouse }) {
    const t = (time % 9) / 9
    const down = Math.min(1, t * 1.7)
    beam.position.y = at[1] + h / 2 - 0.02 - down * (h - 0.04)
    beam.visible = t * 1.7 < 1
    marks.forEach((m, i) => { m.visible = i !== 7 && down > (Math.floor(i / 3) + 0.4 + (i % 3) * 0.12) / 3 && t < 0.94 })
    cam.rotation.y += (mouse.x * 0.75 - 0.1 - cam.rotation.y) * chase(dt, 6)
    cam.rotation.x += (-mouse.y * 0.4 - cam.rotation.x) * chase(dt, 6)
    look += (mouse.x * 0.9 - 0.2 + Math.sin(time * 0.6) * 0.12 - look) * chase(dt, 3)
    nod += (mouse.y * 0.25 - nod) * chase(dt, 3)
    pose({ ...idle(SIT, time), head: [nod, look, 0] })
  } }
}

/** Event Portal: the five designs hung up like party posters, under a mirror ball. */
function events(things: Thing[], shots: ReturnType<TextureLoader['load']>): Goods {
  const stand = new Group()
  const v = 380 / 1880
  const spots: [number, number, number][] = [[-2.5, 2.93, 0.03], [-1.93, 2.9, -0.02], [-1.36, 2.94, 0.02], [-2.22, 1.97, -0.02], [-1.62, 1.98, 0.03]]
  stand.add(new Mesh(sheet(spots.map(([x, y, turn], i) => ({ at: [x, y, -1.42] as Point, turn, size: [0.52, 0.74] as [number, number], view: [i / 5, 0, (i + 1) / 5, v] as [number, number, number, number] }))), soft({ picture: shots, tinted: false, glow: 0.55, both: true, lamps: lit(3) })))
  const ball = new Mesh(kit((k) => {
    const rnd = random(9)
    for (let r = 1; r < 9; r++) {
      const a = (r * Math.PI) / 9
      const n = Math.max(4, Math.round(17 * Math.sin(a)))
      for (let i = 0; i < n; i++) k.inside({ turn: [0, (i * Math.PI * 2) / n, 0] }, () => k.inside({ turn: [a - Math.PI / 2, 0, 0] }, () => k.box([0, 0, 0.29], [0.1, 0.095, 0.012], ['#f4f7ff', '#8fa3c4', '#c8d6ee', '#5e7196', '#ffe2ad'][Math.floor(rnd() * 5)], { of: 'metal', faces: 'f', cell: 9 })))
    }
    k.put(new SphereGeometry(0.283, 18, 12), '#39435c', { of: 'metal' })
  }), soft({ lamps: [[[3 * APART - 0.6, 3.6, 2.4], '#ffffff', 16], lit(3)[0]], glow: 0.25 }))
  ball.position.set(-2.28, 3.05, 0.1)
  // every spot on the wall is where the light from one mirror lands
  const n = 240
  const rnd = random(23)
  const ways = new Float32Array(n * 3).map((_, i) => (i % 3 === 0 ? rnd() * 6.283 : i % 3 === 1 ? (rnd() - 0.55) * 1.5 : rnd()))
  const light = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(ways, 3)), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { turn: { value: 0 }, at: { value: new Vector3(3 * APART - 2.28, 3.05, 0.1) }, size: { value: 10 } },
    vertexShader: `uniform float turn; uniform vec3 at; uniform float size; varying float vSeed;
      void main() {
        float a = position.x + turn;
        vec3 d = vec3(sin(a) * cos(position.y), sin(position.y), -cos(a) * cos(position.y));
        vec3 p = at + d * (1.6 / max(.05, -d.z));
        bool lands = d.z < -.12 && abs(p.x - at.x - 2.28) < 2.95 && p.y > 1.2 && p.y < 3.9;
        vSeed = position.z;
        gl_Position = lands ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
        gl_PointSize = size * (.7 + .6 * position.z) / gl_Position.w;
      }`,
    fragmentShader: `varying float vSeed;
      void main() { float r = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1., .86, .62), vec3(.62, .8, 1.), vSeed) * .5 * smoothstep(.5, .3, r), 1.); }`,
  }))
  light.frustumCulled = false
  light.position.x = -3 * APART // the shader places the spots in the hall by itself
  const box = hit([-2.28, 3.05, 0.1], [0.9, 0.9, 0.7])
  stand.add(ball, light, box)
  let quick = 0
  const say = turns(['Same party, five outfits.', 'One ticket, please.', 'The floor is open.'])
  things.push({ hit: box, label: 'Spin the ball', tap: () => { quick = 1; return say() } })
  return { stand, frame({ dt }) {
    quick = Math.max(0, quick - dt * 0.3)
    ball.rotation.y += dt * (0.35 + quick * 5)
    light.material.uniforms.turn.value = ball.rotation.y
    light.material.uniforms.size.value = innerHeight * Math.min(devicePixelRatio, 2) * 0.17
  } }
}

/** AI Lead Qualifier: three tin robots. The one in the middle holds up a letter and waits for a yes. */
function robots(things: Thing[]): Goods {
  const stand = new Group()
  const paint = soft({ lamps: lit(4) })
  const team = (['#b9c2cc', '#d0653e', '#4f93a8'] as const).map((ink, i) => {
    const g = new Group()
    g.position.set(-2.25 + i * 0.72, 1.155, 0.42)
    g.add(new Mesh(kit((k) => {
      k.box([0, 0.3, 0], [0.34, 0.32, 0.24], ink, { of: 'metal' })
      k.box([0, 0.31, 0.125], [0.2, 0.15, 0.012], '#20242c', { cell: 9 })
      for (let b = 0; b < 3; b++) k.put(new SphereGeometry(0.02, 8, 6), ['#ff7a59', '#ffd166', '#57e08c'][b], { at: [-0.055 + b * 0.055, 0.32, 0.134], of: 'glow' })
      for (const s of [-1, 1]) { k.box([s * 0.09, 0.07, 0], [0.1, 0.14, 0.15], '#4b505a', { of: 'metal' }); if (i !== 1) rod(k, [s * 0.19, 0.4, 0], [s * 0.27, 0.2, 0.1], 0.028, '#8d95a0', { round: 8 }) }
    }), paint))
    const head = new Mesh(kit((k) => {
      k.box([0, 0.1, 0], [0.28, 0.2, 0.2], ink, { of: 'metal' })
      for (const s of [-1, 1]) { k.put(tube(0.045, 0.03, 16), '#20242c', { at: [s * 0.065, 0.115, 0.105], turn: [Math.PI / 2, 0, 0] }); k.put(new SphereGeometry(0.03, 10, 8), '#bff3ff', { at: [s * 0.065, 0.115, 0.115], of: 'glow' }) }
      k.box([0, 0.035, 0.102], [0.12, 0.016, 0.01], '#20242c', { cell: 9 })
      rod(k, [0, 0.2, 0], [0, 0.32, 0], 0.008, '#8d95a0')
      k.put(new SphereGeometry(0.025, 8, 6), '#ff7a59', { at: [0, 0.34, 0], of: 'glow' })
    }), paint)
    head.position.y = 0.48
    g.add(head)
    stand.add(g)
    return Object.assign(g, { head })
  })
  const letter = new Group()
  letter.position.set(0, 0.3, 0.16)
  letter.add(new Mesh(kit((k) => {
    for (const s of [-1, 1]) rod(k, [s * 0.19, 0.08, -0.16], [s * 0.16, 0.0, 0.04], 0.028, '#8d95a0', { round: 8 })
    k.box([0, 0.02, 0.05], [0.34, 0.23, 0.012], '#f6efdd', { cell: 9 })
    rod(k, [-0.165, 0.13, 0.058], [0, 0.01, 0.06], 0.004, '#b9a88a'); rod(k, [0.165, 0.13, 0.058], [0, 0.01, 0.06], 0.004, '#b9a88a')
    k.put(tube(0.03, 0.012, 14), '#b3234b', { at: [0, 0.01, 0.062], turn: [Math.PI / 2, 0, 0] })
  }), paint))
  team[1].add(letter)
  const box = hit([-1.53, 1.6, 0.45], [2.2, 1.1, 0.5])
  stand.add(box)
  let asked = 0
  const say = turns(['May I send it? May I?', 'Not before you have read it.', 'Found one! Their website is a photo of a leaflet.'])
  things.push({ hit: box, label: 'Ask the robots', tap: () => { asked = 1; return say() } })
  return { stand, frame({ time, dt, mouse }) {
    asked = Math.max(0, asked - dt * 0.4)
    const up = Math.sin(Math.min(1, asked * 1.6) * Math.PI * 0.5)
    letter.position.y = 0.3 + up * 0.42 + Math.sin(time * 2.2) * 0.012
    team.forEach((r, i) => {
      r.head.rotation.y += ((i === 1 ? mouse.x * 0.5 : (i ? -1 : 1) * 0.6 * (asked ? 1 : Math.sin(time * 0.5 + i))) - r.head.rotation.y) * chase(dt, 4)
      r.head.rotation.x = Math.sin(time * 1.4 + i * 2) * 0.05 - up * (i === 1 ? 0.25 : 0)
    })
  } }
}

/** Ready!: a path of levels that lights up one after the other, and a microphone for the answer. */
function levels(things: Thing[]): Goods {
  const stand = new Group()
  const icons = paper(640, 128, (c, write) => {
    for (let i = 0; i < 5; i++) {
      const x = 64 + i * 128
      c.fillStyle = ['#ffb25c', '#ffb25c', '#ffb25c', '#ffd86b', '#ff8f6b'][i]
      c.beginPath(); c.arc(x, 64, 62, 0, 7); c.fill()
      if (i === 4) { c.fillStyle = '#5a2410'; c.beginPath(); for (let p = 0; p < 10; p++) { const [a, r] = [(p * Math.PI) / 5, p % 2 ? 17 : 38]; c.lineTo(x + Math.sin(a) * r, 66 - Math.cos(a) * r) } c.fill() } else write(String(i + 1), x, 90, 74, '#5a2410')
    }
  })
  const path: [number, number][] = [[-2.42, 1.66], [-1.62, 1.98], [-2.36, 2.38], [-1.56, 2.72], [-2.1, 3.16]]
  const discs = path.map(([x, y], i) => {
    const m = new Mesh(new PlaneGeometry(0.46, 0.46), soft({ picture: icons, tinted: false, cut: true, glow: 0.2, lamps: lit(5) }))
    ;(m.material.uniforms.crop.value as number[]).splice(0, 4, 1 / 5, 1, i / 5, 0)
    m.position.set(x, y, -1.46)
    return m
  })
  stand.add(...discs, new Mesh(kit((k) => {
    path.forEach(([x, y], i) => {
      k.put(tube(0.27, 0.05, 28), '#f0e0bd', { at: [x, y, -1.495], turn: [Math.PI / 2, 0, 0] })
      if (i) { const [px, py] = path[i - 1]; for (let d = 1; d < 5; d++) k.put(new SphereGeometry(0.03, 8, 6), '#f0e0bd', { at: [px + ((x - px) * (d + 1.2)) / 7.4, py + ((y - py) * (d + 1.2)) / 7.4, -1.49] }) }
    })
    // the microphone
    k.put(tube(0.15, 0.03, 22), '#2a2d35', { at: [-0.7, 1.17, 0.42], of: 'metal' })
    rod(k, [-0.7, 1.18, 0.42], [-0.7, 1.62, 0.42], 0.016, '#9aa2ae', { round: 8 })
    rod(k, [-0.7, 1.6, 0.42], [-0.7, 1.75, 0.5], 0.045, '#2a2d35', { round: 14, top: 0.055 })
    k.put(new SphereGeometry(0.085, 18, 13), '#aab2bf', { at: [-0.7, 1.81, 0.53], of: 'metal' })
    k.put(new TorusGeometry(0.083, 0.012, 6, 20), '#d9ad5e', { at: [-0.7, 1.8, 0.525], turn: [0.95, 0, 0], of: 'metal' })
  }), soft({ lamps: lit(5) })))
  const mic = hit([-0.7, 1.55, 0.45], [0.5, 0.85, 0.5])
  const board = hit([-1.98, 2.42, -0.62], [1.8, 2.1, 1.7]) // reaches out past the stall's own box, else the stall takes every click
  stand.add(mic, board)
  let since = 9
  things.push({ hit: mic, label: 'Answer the question', tap: turns(['So, tell me about yourself.', 'Breathe. Then answer.', 'Good. Again, without the umm.']) }, { hit: board, label: 'Play the levels', tap: () => { since = 0; return 'Level up.' } })
  return { stand, frame({ time, dt }) {
    since += dt
    discs.forEach((d, i) => {
      const beat = since < 3 ? since * 2.4 - i : ((time * 0.8) % 8) - i
      const lit = Math.exp(-Math.max(0, beat - 0.2) * 1.1) * Math.min(1, Math.max(0, beat * 5))
      d.material.uniforms.glow.value = 0.2 + lit * 0.75
      d.scale.setScalar(1 + lit * 0.09)
    })
  } }
}

const make: Make = async (go, soon) => {
  const shots = new TextureLoader().load('/market/stalls.webp')
  shots.colorSpace = SRGBColorSpace
  shots.anisotropy = 8
  shots.wrapT = RepeatWrapping
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 0.4, 90)
  const paint = soft({ baked: true, both: true })
  // whatever works on its own starts now: the graphics card on the surfaces, the helper on the stalls. The rest is made meanwhile
  soon(new Mesh(bit, paint), halo([0, 0, 0], '#ffffff', 1, 1), ...swatches({}, PAINTED, fur(9)))
  const shapes = built('market')
  await fetchCat()

  const things: Thing[] = []
  const goods = [bounty, identity, faces, (t: Thing[]) => events(t, shots), robots, levels].map((make, i) => {
    const g = make(things)
    g.stand.position.x += i * APART
    scene.add(g.stand)
    return g
  })
  stalls.forEach((s, i) => {
    const { ink, shade } = paints[i]
    const sign = new Mesh(new PlaneGeometry(4.4, 0.66), soft({ picture: painted(s.name, 1024, 154, { ink, shade }), tinted: false, clear: true, glow: 1.2 }))
    sign.name = s.name
    sign.position.set(i * APART, 4.5, 0.56)
    const shot = new Mesh(new PlaneGeometry(...PICTURE.size), soft({ picture: shots, tinted: false, glow: 0.88, own: true }))
    ;(shot.material.uniforms.crop.value as number[]).splice(0, 4, 0.5, 500 / 1880, (i % 2) * 0.5, 1 - ((Math.floor(i / 2) + 1) * 500) / 1880)
    shot.position.set(i * APART + PICTURE.at[0], PICTURE.at[1], PICTURE.at[2])
    const box = hit([i * APART, 2.55, -0.75], [6.2, 4.9, 1.8])
    scene.add(sign, shot, box)
    things.push({ hit: box, label: s.name, tap: () => { door = i; go(`/work/${s.slug}`, s.wall) }, hover: (on) => { goal = on ? 1 : 0; if (on) air.lift.value.set(i * APART - 3.2, i * APART + 3.2, air.lift.value.z) } })
  })

  for (const { geometry, lamps } of Object.values(await shapes)) {
    scene.add(new Mesh(geometry, paint))
    for (const l of lamps) if (l.power > 2 && !l.across) scene.add(halo(l.at, l.color, 0.5 + Math.sqrt(l.power) * 0.34, 0.3))
  }

  let [lift, goal] = [0, 0]
  let [door, into] = [-1, 0]
  let wide = true
  const base = { w: 1, h: 1 }
  const [eye, look] = [new Vector3(), new Vector3()]
  const hall = new Color('#110d16')
  return {
    scene,
    camera,
    things,
    resize(w, h) {
      wide = w / h > 0.9
      Object.assign(base, { w, h })
      camera.fov = Math.max(wide ? 30 : 40, (Math.atan((wide ? 0.555 : 0.262) / (w / h)) * 360) / Math.PI)
    },
    frame(f) {
      const s = f.walk * LENGTH
      const [stop, near, away] = [along(s), arrive(s), leave(s)]
      const at = stop * APART
      const { mouse } = f
      air.late.value = 0.8
      air.indoors.value = 1
      air.hall.value.copy(hall)
      air.near.value = 0.011
      air.sky.value.setRGB(0.05, 0.06, 0.11)
      air.who.value = at
      air.dim.value = mix(1, 0.3, near * (1 - away))
      lift += (goal - lift) * chase(f.dt, 9)
      air.lift.value.z = lift * 0.35

      eye.set(at + mouse.x * 0.35, 1.75 + mouse.y * 0.12, wide ? 10.4 : 12.4)
      look.set(at + mouse.x * 0.15, 2.72, 0)
      // in through the gate, down the whole row, and at the far end one look back over all of it
      eye.lerp(new Vector3(-14 + mouse.x * 0.5, 2.5 + mouse.y * 0.2, 7), 1 - near)
      look.lerp(new Vector3(wide ? 5.2 : 4.9, 2.7, wide ? 1.5 : 0.5), 1 - near)
      const end = APART * (stalls.length - 1)
      eye.lerp(new Vector3(end + 14 + mouse.x * 0.5, 2.7 + mouse.y * 0.2, 7), away)
      look.lerp(new Vector3(end - (wide ? 5.2 : 4.9), 2.7, wide ? 1.5 : 0.5), away)
      if (door >= 0) into = Math.min(1, into + f.dt * 2.2)
      if (into) { const t = into * into * 0.7; eye.lerp(new Vector3(door * APART + 0.5, 2.1, 3), t); look.lerp(new Vector3(door * APART + 0.9, 2.4, -1.4), t) }
      camera.position.copy(eye)
      camera.lookAt(look)
      camera.setViewOffset(base.w, base.h, wide ? -base.w * 0.17 * (1 - into) : 0, wide ? 0 : base.h * 0.075 * (1 - into), base.w, base.h)
      for (const g of goods) g.frame?.(f)
    },
    wake: () => { door = -1; into = goal = lift = 0 },
  }
}
export default make
