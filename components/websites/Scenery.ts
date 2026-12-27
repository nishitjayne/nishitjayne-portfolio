/** The merry-go-round on show: six websites that turn to face the visitor. The one in front is the real, running website, laid over its screen (Live.tsx). */
import { BoxGeometry, Color, Group, ImageBitmapLoader, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, SRGBColorSpace, Texture, TextureLoader, Vector3, type ShaderMaterial } from 'three'
import { sites } from '@/lib/projects'
import { halo, hit, kit, turns } from '../scene/bits.ts'
import { cat, CHARCOAL, GINGER, LEAP, SILVER } from '../scene/cat.ts'
import { Kit, type Point } from '../scene/kit.ts'
import { fetchLight } from '../scene/light.ts'
import { sky, wetRoad } from '../scene/outside.ts'
import { LAMP, rod, WARM } from '../scene/parts.ts'
import { air, soft } from '../scene/soft.ts'
import type { Make, Thing } from '../scene/stage.ts'
import { rickshaw } from '../scene/toys.ts'
import { moods, spill } from './moods.ts'
import { pin, ride as talk } from './now.ts'
import { arrive, leave, LENGTH, read, SEATS, turned } from './plan.ts'
import websites, { FAR } from './set.ts'

const TAU = Math.PI * 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const SAY = { cat: ['Meow. Faster!', 'Again! Again!', 'I was here first.'], auto: ['Meter chalu hai.', 'One round only. No Bandra.', 'Return khali, extra lagega.'] }

/** Width, height and middle of a screen, in metres, and the size of the website on it in dots. */
const SCREEN = { wide: { w: 5.6, h: 3.5, y: 2.72, dots: [1440, 900] }, tall: { w: 2.4, h: 3.69, y: 2.62, dots: [390, 600] } }

/** Six framed screens, all wide or all tall, with their bulbs. */
function screens(tall: boolean, reel: Texture) {
  const all = new Group()
  const { w, h, y } = SCREEN[tall ? 'tall' : 'wide']
  /** a point on the face of a screen, `u` and `v` from -0.5 to 0.5 */
  const on = (u: number, v: number, out = 0, more = 0): Point => [u * (w + more), y + v * (h + more), out]
  const wood = new Kit()
  const lights = [new Kit(), new Kit(), new Kit()]
  const faces: Mesh<PlaneGeometry, ShaderMaterial>[] = []
  for (let i = 0; i < SEATS; i++) {
    const a = (i * TAU) / SEATS
    const spot = { at: [Math.sin(a) * FAR, 0, Math.cos(a) * FAR] as Point, turn: [0, a, 0] as Point }
    wood.inside(spot, () => {
      wood.put(new BoxGeometry(w + 0.3, h + 0.3, 0.08), '#1a1226', { at: [0, y, -0.06], of: 'metal' })
      // a brass edge, and inside it a tube of light in the colour of the website
      for (const [more, r, ink, of] of [[0.3, 0.03, '#d9ad5e', 'metal'], [0.05, 0.02, moods[sites[i].slug].ink, 'glow']] as const) {
        for (const v of [-0.5, 0.5]) rod(wood, on(-0.5, v, 0.02, more), on(0.5, v, 0.02, more), r, ink, { round: 6, of })
        for (const u of [-0.5, 0.5]) rod(wood, on(u, -0.5, 0.02, more), on(u, 0.5, 0.02, more), r, ink, { round: 6, of })
      }
      for (const u of [-0.32, 0.32]) { const [px] = on(u, 0); rod(wood, [px, 0.46, -0.24], [px, 5.3, -0.24], 0.045, '#c79a4f', { round: 8 }) }
      // the pole of the rider beside it
      rod(wood, [Math.sin(TAU / 12) * 6.75, 0.46, Math.cos(TAU / 12) * 6.75 - FAR], [Math.sin(TAU / 12) * 6.75, 5.3, Math.cos(TAU / 12) * 6.75 - FAR], 0.045, '#d9ad5e', { round: 8 })
    })
    const [across, down] = tall ? [15, 23] : [42, 26]
    let b = 0
    const bulb = (u: number, v: number) => { const k = lights[b++ % 3]; k.inside(spot, () => k.put(new SphereGeometry(0.02, 6, 4), '#ffd694', { at: on(u, v, 0.03, 0.18), of: 'glow' })) }
    for (let s = 0; s < across; s++) bulb(s / across - 0.5, 0.5)
    for (let s = 0; s < down; s++) bulb(0.5, 0.5 - s / down)
    for (let s = 0; s < across; s++) bulb(0.5 - s / across, -0.5)
    for (let s = 0; s < down; s++) bulb(-0.5, s / down - 0.5)

    const face = new Mesh(new PlaneGeometry(w, h), soft({ picture: reel, tinted: false, glow: 0.9 }))
    face.material.toneMapped = false // a website keeps its own colours
    face.geometry.translate(0, y, 0)
    face.position.set(...spot.at)
    face.rotation.y = a
    faces.push(face)
  }
  const shine = lights.map((k) => new Mesh(k.geometry(), soft()))
  all.add(new Mesh(wood.geometry(), soft({ both: true, lamps: [[[2.5, 5.2, FAR + 5], WARM, 26], [[-4, 4.6, FAR + 3], LAMP, 12]] })), ...shine, ...faces)

  // the still picture of the reel until the real film is here
  const films: (Texture | undefined)[] = []
  const view = (film: Texture) => { const { width, height } = film.image as { width: number; height: number }; return Math.min(1, ((h / w) * width) / height) }
  const crop = (i: number) => faces[i].material.uniforms.crop.value as number[]
  for (let i = 0; i < SEATS; i++) crop(i).splice(0, 4, ...(tall ? [0.32, 1 / 6, 0.34, 1 - (i + 1) / 6] : [1, 1 / 6, 0, 1 - (i + 1) / 6]))
  const loader = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' })
  const fetchFilm = async (i: number) => {
    const t = new Texture(await loader.loadAsync(`/websites/${sites[i].slug}-${tall ? 'tall' : 'wide'}.webp`))
    t.flipY = false
    t.colorSpace = SRGBColorSpace
    t.minFilter = LinearMipmapLinearFilter
    t.anisotropy = 8
    t.needsUpdate = true
    films[i] = t
  }
  // one after the other, the first one first, so nothing else on the page has to wait
  ;(async () => { for (let i = 0; i < SEATS; i++) await fetchFilm(i).catch(() => {}) })()

  return {
    all,
    /** `at` is how far down each website is, `front` which seat faces the visitor */
    frame(time: number, front: number, at: (seat: number) => number) {
      shine.forEach((m, i) => { m.material.uniforms.power.value = 0.42 + 0.75 * Math.max(0, Math.sin(time * 3.2 - (i * TAU) / 3)) })
      faces.forEach((f, i) => {
        const film = films[i]
        if (film && f.material.uniforms.picture.value !== film) f.material.uniforms.picture.value = film
        if (film) { const part = view(film); crop(i).splice(0, 4, 1, part, 0, (1 - part) * (1 - at(i))) }
        const off = Math.abs(((i - front + SEATS * 1.5) % SEATS) - SEATS / 2)
        f.material.uniforms.glow.value = mix(0.94, 0.22, Math.min(1, off))
      })
    },
  }
}

const make: Make = async (go) => {
  const pieces = websites()
  const reel = new TextureLoader().load('/websites/reel.webp')
  reel.colorSpace = SRGBColorSpace
  const light = await fetchLight('websites', pieces)
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 0.5, 120)
  const { road, reflect, resize } = wetRoad(pieces.floor.geometry(light?.floor), 1)
  const paint = soft({ baked: true, both: true })
  const ride = new Group()
  ride.add(new Mesh(pieces.ride.geometry(light?.ride), paint))
  const dust = spill()
  // the light a screen throws round itself
  const shine = halo([0, 2.7, FAR - 0.5], '#ffffff', 13, 1)
  scene.add(sky(), road, new Mesh(pieces.hall.geometry(light?.hall), paint), ride, shine, dust.points)
  for (const l of pieces.hall.lamps) scene.add(halo(l.at, l.color, 2.1, 0.3))

  // cats and autos instead of horses
  const things: Thing[] = []
  const riders = Array.from({ length: SEATS }, (_, i) => {
    const a = ((i + 0.5) * TAU) / SEATS
    const lamps: [Point, string, number][] = [[[2.5, 5, FAR + 4.5], WARM, 52], [[-3, 4.4, FAR + 3], LAMP, 26]]
    const m = new Group()
    if (i % 2) m.add(new Mesh(kit((k) => k.inside({ scale: 0.62, at: [0, -0.55, 0] }, () => rickshaw(k))), soft({ both: true, lamps })))
    else {
      const { mesh } = cat([CHARCOAL, GINGER, SILVER][i / 2], lamps, LEAP, true)
      const saddle = new Mesh(kit((k) => k.put(new SphereGeometry(1, 20, 10, 0, TAU, 0, 1.3), ['#a3323b', '#2f6f8f', '#7a2442'][i / 2], { at: [0.005, 0.262, 0], scale: [0.1, 0.082, 0.073], of: 'cloth' })), soft({ both: true, lamps }))
      for (const part of [mesh, saddle]) { part.scale.setScalar(2.05); part.position.y = -0.55; m.add(part) }
    }
    const box = hit([0, 0, 0], [1.7, 1.6, 1])
    m.position.set(Math.sin(a) * 6.75, 2, Math.cos(a) * 6.75)
    m.rotation.y = a + Math.PI
    m.add(box)
    ride.add(m)
    const kind = i % 2 ? 'auto' : 'cat'
    things.push({ hit: box, label: i % 2 ? 'Hail the auto' : 'Pet the cat', tap: turns(SAY[kind]) })
    return m
  })

  const made: Partial<Record<'wide' | 'tall', ReturnType<typeof screens>>> = {}
  let shown: ReturnType<typeof screens> | undefined
  let wide = true
  let front = 0
  sites.forEach((site, i) => {
    const a = (i * TAU) / SEATS
    const box = hit([Math.sin(a) * FAR, 2.6, Math.cos(a) * FAR], [1, 3.6, 0.3])
    box.rotation.y = a
    ride.add(box)
    things.push({
      hit: box,
      get label() { return Math.round(front) !== i ? site.name : site.live ? 'Step inside' : site.link ? site.link.label : `How ${site.name} was made` },
      tap: () => site.live && Math.round(front) === i ? talk.step() as undefined : go(Math.round(front) !== i ? `#${site.slug}` : (site.link?.href ?? `/work/${site.slug}`), site.wall),
    })
  })
  const base = { w: 1, h: 1 }
  // where a screen stands in the window: under the bar, over the line of names, up to the right edge of the page
  const place = { x: 0, y: 0, d: 8 }
  let [inside, seat, calmFor, tallness, sent, was] = [0, -2, 0, 900, -1, 0]
  const ink = new Color()
  /** How far the camera is from a screen that takes up `px` dots of the window's height. */
  const distance = (px: number, high: number) => (high * base.h) / px / 2 / Math.tan((camera.fov * Math.PI) / 360)
  /** Puts the real website on the front screen, dot for dot. */
  const lay = (pane: HTMLElement, i: number) => {
    const { w, h, y, dots } = SCREEN[wide ? 'wide' : 'tall']
    ride.updateMatrixWorld()
    camera.updateMatrixWorld()
    const a = (i * TAU) / SEATS
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => {
      const p = new Vector3((u * w) / 2, y + (v * h) / 2, FAR + 0.004).applyAxisAngle(new Vector3(0, 1, 0), a).applyMatrix4(ride.matrixWorld).project(camera)
      return [(p.x * 0.5 + 0.5) * base.w, (0.5 - p.y * 0.5) * base.h]
    })
    // inside, the website goes on down to the end of the window
    const down = inside === 1 ? Math.max(dots[1], Math.floor((base.h - corners[0][1]) / ((corners[1][0] - corners[0][0]) / dots[0]))) : dots[1]
    Object.assign(pane.style, { width: `${dots[0]}px`, height: `${down}px`, transform: pin(dots[0], dots[1], corners) })
  }
  const [eye, look] = [new Vector3(), new Vector3()]
  let idle = 0
  let rested = false
  let sway = 1
  let easy = false
  return {
    scene,
    camera,
    things,
    resize(w, h) {
      wide = w / h > 0.9
      Object.assign(base, { w, h })
      camera.fov = Math.max(wide ? 30 : 40, (Math.atan((wide ? 0.555 : 0.262) / (w / h)) * 360) / Math.PI)
      const side = document.querySelector('.brand')?.getBoundingClientRect().left ?? 24
      const words = document.querySelector<HTMLElement>('.words:not(:first-of-type)')?.offsetWidth ?? 0
      const screen = SCREEN[wide ? 'wide' : 'tall']
      const [top, end] = wide ? [96, h - 104] : [80, h - Math.min(300, h * 0.36)]
      // with its frame it reaches from beside the words to the edge of the page
      const [across, down] = [screen.w + 0.36, screen.h + 0.36]
      const metre = Math.min((end - top) / down, (wide ? w - 2 * side - words - Math.max(28, w * 0.024) : w - side) / across)
      Object.assign(place, { x: wide ? w - side - (metre * across) / 2 : w / 2, y: (top + end) / 2, d: distance(metre * screen.h, screen.h) })
      rested = false
      const kind = wide ? 'wide' : 'tall'
      if (shown !== made[kind] || !shown) {
        if (shown) ride.remove(shown.all)
        inside = 0
        shown = made[kind] ??= screens(!wide, reel)
        ride.add(shown.all)
        for (const t of things.slice(SEATS)) t.hit.scale.x = wide ? 5.6 : 2.4
      }
      resize(w, h)
    },
    rest: () => rested && talk.inside,
    easy: () => easy,
    frame({ walk, time, dt, mouse }) {
      const s = walk * LENGTH
      const [near, away] = [arrive(s), leave(s)]
      const far = Math.max(1 - near, away)
      air.late.value = 0.95
      air.indoors.value = 1
      air.near.value = 0.0085
      air.sky.value.setRGB(0.06, 0.085, 0.19)
      air.who.value = 0
      air.dim.value = 1
      air.lift.value.z = 0

      front = turned(s)
      // which website is in front, once the ride has stopped turning: loading one while it turns makes it stutter. Whoever only flies past, on the way to another one, loads nothing
      const near1 = Math.round(front)
      const still = far < 0.35 && Math.abs(front - near1) < 0.012
      calmFor = still && (!dt || Math.abs(s - was) <= dt * 2.5) ? calmFor + (dt || 1) : 0
      was = s
      const now = calmFor > 0.08 ? near1 : near < 0.1 && dt ? -1 : seat
      if (now !== seat) { seat = now; sent = -1; talk.turn(seat) }
      const goal = talk.inside && still ? 1 : 0
      inside = !dt || Math.abs(goal - inside) < 0.0015 ? goal : inside + (goal - inside) * (1 - Math.exp(-dt * 6.5))
      const mood = moods[sites[near1].slug]
      const here = 1 - Math.min(1, far + Math.abs(front - near1) * 4)
      ink.lerp(new Color(mood.ink), 1 - Math.exp(-(dt || 1) * 5))
      air.hall.value.set('#0c1424').lerp(ink, 0.16 * here)
      shine.material.color.copy(ink).multiplyScalar(0.5 * here * (1 - inside))
      dust.frame(time, sites[near1].slug, here * (1 - inside), tallness)
      idle = far > 0.98 ? (idle + dt * 0.16) % TAU : idle
      ride.rotation.y = -(front / SEATS) * TAU - idle * (away > 0 ? away : 1 - near)
      shown!.frame(time, front, (i) => read(i, s))
      // the house lights go down for the film
      paint.uniforms.power.value = mix(mix(0.62, 0.24, here), 1, far)
      riders.forEach((m, i) => { m.position.y = 2.15 + Math.sin(time * 1.5 + i * 2.1) * 0.42 })

      // a step back while the next one comes round
      const pull = Math.sin((front % 1) * Math.PI)
      const { y, h, w } = SCREEN[wide ? 'wide' : 'tall']
      // inside, the screen fills the window below the bar
      const full = Math.min(base.h - 64 - (wide ? 20 : 8), ((base.w - (wide ? 40 : 0)) * h) / w)
      const d = mix(place.d, distance(full, h), inside)
      // the camera stands still in front of a real website, which is then the only thing that has to run smoothly
      const real = seat >= 0 && still && !!talk.pane?.hasAttribute('data-here')
      sway += ((real ? 0 : 1) - sway) * (1 - Math.exp(-dt * 5))
      if (sway < 0.004) sway = 0
      easy = real && !sway && (inside === 0 || inside === 1)
      const free = (1 - inside) * sway
      eye.set(mouse.x * 0.5 * free, y + mouse.y * 0.18 * free, FAR + d + pull * 2.3)
      look.set(0, y, 0)
      eye.lerp(new Vector3(mouse.x * 1.2, wide ? 3.1 : 3.4, wide ? 27 : 29), far)
      look.lerp(new Vector3(0, wide ? 4.3 : 4.5, 0), far)
      camera.position.copy(eye)
      camera.lookAt(look)
      camera.setViewOffset(base.w, base.h, mix(mix(base.w / 2 - place.x, 0, inside), wide ? -base.w * 0.17 : 0, far), mix(mix(base.h / 2 - place.y, base.h / 2 - 64 - full / 2, inside), wide ? 0 : base.h * 0.14, far), base.w, base.h)

      // the real website goes where its screen is, and as far down as the visitor has scrolled
      const { pane } = talk
      if (pane) {
        const on = seat >= 0 && Math.abs(front - seat) < 0.02 && far < 0.6
        if (pane.hasAttribute('data-off') === on) pane.toggleAttribute('data-off', !on)
        if (on) {
          lay(pane, seat)
          talk.at = read(seat, s)
          if (talk.at > 0.5) talk.half(seat)
          if (talk.inside) sent = -1 // its own scrolling counts in there; back outside it follows the ride again
          else if (talk.at !== sent) { sent = talk.at; pane.querySelector<HTMLIFrameElement>('iframe[data-front]')?.contentWindow?.postMessage({ ride: sent }, '*') }
        }
      }
      rested = inside === 1 // nothing moves out here any more: the website gets the whole computer
    },
    before: (gl) => { tallness = gl.domElement.height; reflect(gl, scene, camera, [dust.points, shine]) },
    wake: () => { idle = 0 },
  }
}
export default make
