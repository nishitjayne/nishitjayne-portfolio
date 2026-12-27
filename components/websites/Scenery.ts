/** The merry-go-round on show: six websites that turn to face the visitor and scroll as the page scrolls. */
import { CylinderGeometry, Group, ImageBitmapLoader, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, Scene, SphereGeometry, SRGBColorSpace, Texture, TextureLoader, Vector3, type ShaderMaterial } from 'three'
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
import { arrive, leave, LENGTH, read, SEATS, turned } from './plan.ts'
import websites, { FAR } from './set.ts'

const TAU = Math.PI * 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const SAY = { cat: ['Meow. Faster!', 'Again! Again!', 'I was here first.'], auto: ['Meter chalu hai.', 'One round only. No Bandra.', 'Return khali, extra lagega.'] }

/** Six framed screens, all wide or all tall, with their bulbs. */
function screens(tall: boolean, reel: Texture) {
  const all = new Group()
  const [w, h, y, bow] = tall ? [1.85, 3.62, 2.62, 9] : [5.2, 3.25, 2.62, 12]
  const wide = w / bow
  /** a point on the bent face of a screen, `u` and `v` from -0.5 to 0.5 */
  const on = (u: number, v: number, out = 0, more = 0): Point => { const a = u * wide * (1 + more / w); return [Math.sin(a) * (bow + out), y + v * (h + more), Math.cos(a) * (bow + out) - bow] }
  const wood = new Kit()
  const lights = [new Kit(), new Kit(), new Kit()]
  const faces: Mesh<CylinderGeometry, ShaderMaterial>[] = []
  for (let i = 0; i < SEATS; i++) {
    const a = (i * TAU) / SEATS
    const spot = { at: [Math.sin(a) * FAR, 0, Math.cos(a) * FAR] as Point, turn: [0, a, 0] as Point }
    wood.inside(spot, () => {
      wood.put(new CylinderGeometry(bow - 0.03, bow - 0.03, h + 0.42, 16, 1, true, -wide / 2 - 0.21 / bow, wide + 0.42 / bow), '#5a1c2a', { at: [0, y, -bow], of: 'wood' })
      // a red band with a brass line on either side of it
      const n = tall ? 6 : 14
      for (const [more, r, ink] of [[0.03, 0.028, '#d9ad5e'], [0.4, 0.045, '#d9ad5e']] as const) {
        for (const v of [-0.5, 0.5]) for (let s = 0; s < n; s++) rod(wood, on(s / n - 0.5, v, 0.02, more), on((s + 1) / n - 0.5, v, 0.02, more), r, ink, { round: 6 })
        for (const u of [-0.5, 0.5]) rod(wood, on(u, -0.5, 0.02, more), on(u, 0.5, 0.02, more), r, ink, { round: 6 })
      }
      for (const u of [-0.32, 0.32]) { const [px] = on(u, 0); rod(wood, [px, 0.46, -0.24], [px, 5.3, -0.24], 0.045, '#c79a4f', { round: 8 }) }
      // the pole of the rider beside it
      rod(wood, [Math.sin(TAU / 12) * 6.75, 0.46, Math.cos(TAU / 12) * 6.75 - FAR], [Math.sin(TAU / 12) * 6.75, 5.3, Math.cos(TAU / 12) * 6.75 - FAR], 0.045, '#d9ad5e', { round: 8 })
    })
    const [across, down] = tall ? [7, 13] : [19, 12]
    let b = 0
    const bulb = (u: number, v: number) => { const k = lights[b++ % 3]; k.inside(spot, () => k.put(new SphereGeometry(0.047, 8, 6), '#ffd694', { at: on(u, v, 0.05, 0.215), of: 'glow' })) }
    for (let s = 0; s < across; s++) bulb(s / across - 0.5, 0.5)
    for (let s = 0; s < down; s++) bulb(0.5, 0.5 - s / down)
    for (let s = 0; s < across; s++) bulb(0.5 - s / across, -0.5)
    for (let s = 0; s < down; s++) bulb(-0.5, s / down - 0.5)

    const face = new Mesh(new CylinderGeometry(bow, bow, h, 24, 1, true, -wide / 2, wide), soft({ picture: reel, tinted: false, glow: 0.9 }))
    face.material.toneMapped = false // a website keeps its own colours
    face.geometry.translate(0, y, -bow)
    face.position.set(...spot.at)
    face.rotation.y = a
    faces.push(face)
  }
  const shine = lights.map((k) => new Mesh(k.geometry(), soft()))
  all.add(new Mesh(wood.geometry(), soft({ both: true, lamps: [[[2.5, 5.2, FAR + 5], WARM, 34], [[-4, 4.6, FAR + 3], LAMP, 16]] })), ...shine, ...faces)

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
  scene.add(sky(), road, new Mesh(pieces.hall.geometry(light?.hall), paint), ride)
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
      get label() { return Math.round(front) !== i ? site.name : site.live ? 'Scroll it live' : site.link ? site.link.label : `How ${site.name} was made` },
      tap: () => site.live && Math.round(front) === i ? document.getElementById(`live-${site.slug}`)?.click() as undefined : go(Math.round(front) !== i ? `#${site.slug}` : (site.link?.href ?? `/work/${site.slug}`), site.wall),
    })
  })
  const base = { w: 1, h: 1 }
  const [eye, look] = [new Vector3(), new Vector3()]
  let idle = 0
  return {
    scene,
    camera,
    things,
    resize(w, h) {
      wide = w / h > 0.9
      Object.assign(base, { w, h })
      camera.fov = Math.max(wide ? 30 : 40, (Math.atan((wide ? 0.555 : 0.262) / (w / h)) * 360) / Math.PI)
      const kind = wide ? 'wide' : 'tall'
      if (shown !== made[kind] || !shown) {
        if (shown) ride.remove(shown.all)
        shown = made[kind] ??= screens(!wide, reel)
        ride.add(shown.all)
        for (const t of things.slice(SEATS)) t.hit.scale.x = wide ? 5.3 : 2
      }
      resize(w, h)
    },
    frame({ walk, time, dt, mouse }) {
      const s = walk * LENGTH
      const [near, away] = [arrive(s), leave(s)]
      const far = Math.max(1 - near, away)
      air.late.value = 0.95
      air.indoors.value = 1
      air.near.value = 0.0085
      air.hall.value.set('#0c1424')
      air.sky.value.setRGB(0.06, 0.085, 0.19)
      air.who.value = 0
      air.dim.value = 1
      air.lift.value.z = 0

      front = turned(s)
      idle = far > 0.98 ? (idle + dt * 0.16) % TAU : idle
      ride.rotation.y = -(front / SEATS) * TAU - idle * (away > 0 ? away : 1 - near)
      shown!.frame(time, front, (i) => read(i, s))
      // the house lights go down for the film
      paint.uniforms.power.value = mix(0.42, 1, far)
      riders.forEach((m, i) => { m.position.y = 2.15 + Math.sin(time * 1.5 + i * 2.1) * 0.42 })

      // a step back while the next one comes round
      const pull = Math.sin((front % 1) * Math.PI)
      const d = wide ? 8.2 : 5.9
      eye.set(mouse.x * 0.5, 2.5 + mouse.y * 0.18, FAR + d + pull * 1.7)
      look.set(0, wide ? 2.5 : 2.55, 0)
      eye.lerp(new Vector3(mouse.x * 1.2, wide ? 3.1 : 3.4, wide ? 27 : 29), far)
      look.lerp(new Vector3(0, wide ? 4.3 : 4.5, 0), far)
      camera.position.copy(eye)
      camera.lookAt(look)
      camera.setViewOffset(base.w, base.h, wide ? -base.w * 0.17 : 0, wide ? 0 : base.h * mix(0.1, 0.14, far), base.w, base.h)
    },
    before: (gl) => reflect(gl, scene, camera, []),
    wake: () => { idle = 0 },
  }
}
export default make
