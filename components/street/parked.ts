/** What stands in front of the house, and what it does when somebody presses it: it lights up and one hears its engine. */
import { Mesh, PlaneGeometry, Vector3 } from 'three'
import { halo, hit, turns } from '../scene/bits.ts'
import { calm } from '../scene/glide.ts'
import { place, type Point } from '../scene/kit.ts'
import { letters, print } from '../scene/print.ts'
import { soft } from '../scene/soft.ts'
import { PARKED } from './between.ts'
import { lines } from './lines.ts'
import type { Mover } from './moving.ts'
import { GAP, HOME } from './set.ts'
import { LONG, rev, start } from './sound.ts'

const seconds = () => performance.now() / 1000

export function parked(): Mover {
  /** A lamp at a spot of one of them. */
  const lamp = (of: keyof typeof PARKED, at: Point, color: string, size: number) => {
    const { x, y, z } = new Vector3(...at).applyMatrix4(place(PARKED[of]))
    const light = halo([GAP * HOME + x, y, z], color, size, 1)
    light.visible = false
    return light
  }
  const cars = ([
    ['supra', 'supra', 'Rev the Supra', '#fff1d6', [2.3, 0.59, 0.6], [2.76, 1.35, 4.6]],
    ['skyline', 'gtr', 'Rev the GT-R', '#ff2a14', [-2.46, 0.765, 0.665], [3.5, 1.35, 4.8]],
  ] as const).map(([of, engine, label, color, [x, y, z], size]) => {
    const { at } = PARKED[of]
    const say = turns(lines[of])
    const car = { since: -9, long: LONG[engine], lamps: [z, -z].map((s) => lamp(of, [x, y, s], color, 1.5)), thing: { hit: hit([GAP * HOME + at[0], 0.85, at[2]], [...size]), label, tap: () => { car.since = seconds(); rev(engine); return say() } } }
    return car
  })
  const beam = [lamp('trident', [0.64, 0.832, -0.17], '#fff1d6', 2.8), lamp('trident', [0.64, 0.832, -0.17], '#fff1d6', 0.6)]
  // the plate of the Skyline, in two lines like every second one in the city
  const plate = new Mesh(new PlaneGeometry(0.33, 0.145).rotateY(-Math.PI / 2).translate(-2.408, 0.352, 0).applyMatrix4(place(PARKED.skyline)).translate(GAP * HOME, 0, 0), soft({
    picture: print(256, 112, (c, w, h) => {
      c.fillStyle = '#e9e6da'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = c.fillStyle = '#16171c'
      c.lineWidth = 5
      c.strokeRect(5, 5, w - 10, h - 10)
      c.textAlign = 'center'
      c.font = `800 50px ${letters()}`
      for (const [text, y] of [['MH 02', 50], ['GTR 34', 97]] as const) c.fillText(text, w / 2, y)
    }), tinted: false, glow: 0.5,
  }))
  /** What comes out of an exhaust, and where it drifts. */
  const smoke = (of: keyof typeof PARKED, at: Point, drift: Point, wide: number) => {
    const puffs = Array.from({ length: 4 }, () => lamp(of, at, '#8d93a3', 0.2))
    const pipe = puffs[0].position.clone()
    /** `t`: how long the engine has been running, of `long` seconds. */
    return { puffs, blow: (t: number, long: number) => puffs.forEach((puff, i) => {
      const age = (t - i * 0.32) % 1.28
      puff.visible = !calm() && age > 0 && t - age < long
      puff.position.set(pipe.x + age * drift[0], pipe.y + age * drift[1], pipe.z + age * drift[2])
      puff.scale.setScalar((0.12 + age * 0.42) * wide)
      puff.material.opacity = 1 - age / 1.28
    }) }
  }
  const [bike, gtr] = [smoke('trident', [-0.47, 0.26, 0.18], [-0.5, 0.22, 0.1], 1), smoke('skyline', [-2.42, 0.215, -0.44], [-0.35, 0.2, 0.75], 1.5)]
  const say = turns(lines.trident)
  let [on, ran] = [false, -9]
  return {
    objects: [plate, ...cars.flatMap((c) => c.lamps), ...beam, ...bike.puffs, ...gtr.puffs],
    things: [
      ...cars.map((c) => c.thing),
      { hit: hit([GAP * HOME + PARKED.trident.at[0], 0.62, PARKED.trident.at[2]], [2.1, 1.2, 1.2]), label: 'Start the Trident', tap: () => { on = !on; if (on) { ran = seconds(); start() } return say() } },
    ],
    frame() {
      const now = seconds()
      for (const { since, long, lamps } of cars) for (const l of lamps) l.visible = now - since < long
      for (const l of beam) l.visible = on
      bike.blow(now - ran - 0.7, 2.8) // by then it has caught
      gtr.blow(now - cars[1].since, 2.6)
    },
  }
}
