/** The street as it is shown: the set with its light, the sky and city behind it, the wet road, and all that moves. */
import { Mesh, PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, SRGBColorSpace, TextureLoader, Vector3, type Sprite } from 'three'
import { bit, halo, hit, PAINTED, swatches } from '../scene/bits.ts'
import { built } from '../scene/built.ts'
import { fetchCat, fur } from '../scene/cat.ts'
import { city, sky, wetRoad } from '../scene/outside.ts'
import { smooth } from '../scene/path.ts'
import { painted } from '../scene/print.ts'
import { air, soft } from '../scene/soft.ts'
import type { Make, Thing } from '../scene/stage.ts'
import { label, movers, type Moment } from './moving.ts'
import { along, arrive, climb, LENGTH } from './plan.ts'
import { GAP, wide as half } from './set.ts'
import { signs } from './shops.ts'
import { stops } from './stops.ts'
import { ask, rain, weather } from './weather.ts'

const mix = (a: number, b: number, t: number) => a + (b - a) * t

const make: Make = async (go, soon) => {
  const [reel, bills] = ['reel', 'posters'].map((name) => new TextureLoader().load(`/websites/${name}.webp`)) // may arrive later: they hang three shops down the road
  reel.colorSpace = bills.colorSpace = SRGBColorSpace
  reel.wrapT = RepeatWrapping
  reel.anisotropy = bills.anisotropy = 4
  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 0.5, 400)
  const { road, reflect, resize } = wetRoad(bit)
  const paint = soft({ baked: true, both: true })
  const [towers, falling] = [city(bit), rain()]
  // whatever works on its own starts now: the graphics card on the surfaces, the helper on the shops. The rest is made meanwhile
  const beyond = [sky(), towers, road, falling]
  soon(...beyond, new Mesh(bit, paint), halo([0, 0, 0], '#ffffff', 1, 1), ...swatches({}, PAINTED, fur(9)))
  scene.add(...beyond)
  const shapes = built('street')
  await fetchCat()

  const moving = movers(reel, bills)
  const moved = moving.flatMap((m) => m.objects)
  soon(...moved)
  scene.add(...moved)

  for (const { stop, text, at, size, ink, shade, glow = 0.62 } of signs) {
    const sign = new Mesh(new PlaneGeometry(...size), soft({ picture: painted(text, 1024, Math.round((1024 * size[1]) / size[0]), { ink, shade }), tinted: false, clear: true, glow }))
    sign.position.set(stop * GAP + at[0], at[1], at[2])
    scene.add(sign)
  }
  for (const [text, x, ink, shade] of [['Chai', -5.3, '#5c2317', '#e8c069'], ['Vada Pav', GAP * 4 - 5.5, '#7e1f18', '#f0cd78']] as const) {
    const s = label(text, 1.5, 0.4, ink, shade)
    s.position.set(x, 0.87, 0.75 + 0.45)
    scene.add(s)
  }

  // the shops: the light goes up under the mouse, a click walks in
  const things: Thing[] = moving.flatMap((m) => m.things ?? [])
  let [lift, goal] = [0, 0]
  let [door, into] = [-1, 0]
  stops.forEach(({ label, href, wall }, i) => {
    const x = i * GAP
    const top = [5.2, 4.9, 6.6, 6.6, 4.4, 6.2, 5][i]
    things.push({
      hit: hit([x, top / 2, -0.4], [half[i] * 2, top, 2.6]), label,
      tap: () => { if (href[0] === '/') door = i; go(href, wall) },
      hover: (on) => { goal = on ? 1 : 0; if (on) air.lift.value.set(x - half[i] - 0.1, x + half[i] + 0.1, air.lift.value.z) },
    })
  })
  for (const t of things) scene.add(t.hit)

  ask()
  const { road: ground, towers: far, ...rest } = await shapes
  road.geometry = ground.geometry
  towers.geometry = far.geometry
  for (const { geometry, lamps } of Object.values(rest)) {
    scene.add(new Mesh(geometry, paint))
    for (const l of lamps) if (!l.across) scene.add(halo(l.at, l.color, Math.min(3.4, 0.35 + Math.sqrt(l.power) * 0.62), Math.min(0.7, 0.14 + l.power * 0.022)))
  }
  const glows = scene.children.filter((o) => (o as Sprite).isSprite) as Sprite[]
  let bright = -1

  let wide = true
  const [eye, look] = [new Vector3(), new Vector3()]
  const base = { w: 1, h: 1 }
  return {
    scene,
    camera,
    things,
    resize(w, h) {
      wide = w / h > 0.9
      Object.assign(base, { w, h })
      camera.fov = Math.max(wide ? 30 : 40, (Math.atan((wide ? 0.555 : 0.262) / (w / h)) * 360) / Math.PI)
      resize(w, h)
    },
    frame(f) {
      const screens = f.walk * LENGTH
      const [stop, near, up] = [along(screens), arrive(screens), climb(screens)]
      const at = stop * GAP
      const { day, night, rain: wet, haze, cloud } = weather(f.dt, Math.min(1, stop / 5))
      const late = mix(night * 0.45, 1, Math.min(1, (stop / 6) * 0.72 + up * 0.28))
      air.day.value = day
      air.rain.value = wet
      air.cloud.value = cloud
      falling.visible = wet > 0.02
      if (Math.abs(day - bright) > 0.004) { bright = day; for (const s of glows) s.material.opacity = 1 - 0.9 * day }
      air.late.value = late
      air.indoors.value = 0
      air.near.value = mix(0.0075, 0.0048, up) * (1 + haze)
      air.sky.value.setRGB(mix(mix(0.115, 0.046, late), 0.66, day), mix(mix(0.175, 0.068, late), 0.8, day), mix(mix(0.33, 0.15, late), 0.98, day))
      air.who.value = at
      air.dim.value = mix(0.62, 1, up)
      lift += (goal - lift) * (1 - Math.exp(-f.dt * 9))
      air.lift.value.z = lift * 0.45

      // from a step back, along the shops, then up over the roofs
      const { mouse } = f
      eye.set(at + mix(wide ? -1.6 : 0, 0, near) + mouse.x * 0.35, mix(1.95, 1.6, near) + mouse.y * 0.12, mix(wide ? 17.4 : 16.4, 14.5, near))
      look.set(eye.x - mouse.x * 0.2, mix(3.3, 2.7, near), 0)
      if (up > 0) {
        eye.lerp(new Vector3(at + (wide ? 1.5 : 0) + mouse.x * 1.2, wide ? 13 : 15.5, wide ? 17 : 21), up)
        look.lerp(new Vector3(at + (wide ? 1.5 : 0), wide ? 15.5 : 15, -34), smooth(0, 1, up))
      }
      // through the door of the shop that was clicked
      if (door >= 0) into = Math.min(1, into + f.dt * 2.2)
      const step = smooth(0, 1, into * 0.5) * 1.6
      if (step) { eye.lerp(new Vector3(door * GAP, 1.6, 4), step); look.lerp(new Vector3(door * GAP, 1.7, 0), step) }
      camera.position.copy(eye)
      camera.lookAt(look)
      const { w, h } = base
      const aside = 1 - Math.min(1, step)
      camera.setViewOffset(w, h, wide ? -w * 0.17 * aside : 0, wide ? 0 : h * mix(0.085, 0.15, up) * aside, w, h)
      const moment: Moment = { ...f, eye, at, late, wide, climb: up }
      for (const m of moving) m.frame?.(moment)
    },
    wake: () => { door = -1; into = goal = lift = 0 },
    before: (gl) => { if (air.who.value < GAP * 6 || camera.position.y < 6) reflect(gl, scene, camera, []) },
  }
}
export default make
