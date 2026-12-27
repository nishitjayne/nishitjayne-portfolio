/** The city behind the street, in four rows that slide past each other as the visitor walks. */
import { ConeGeometry, CylinderGeometry } from 'three'
import { Kit, random } from '../scene/kit.ts'

export function skyline() {
  const k = new Kit()
  const rnd = random(4242)
  const inks = ['#8c8791', '#7f8794', '#9a8d86', '#86909c', '#a0948c', '#77808f']
  const rows = [ // how far back, how wide and how high the buildings are, and how often there is a gap
    { z: -150, wide: [9, 19], high: [20, 52], gap: 0.18 },
    { z: -84, wide: [7, 14], high: [9, 25], gap: 0.22 },
    { z: -42, wide: [6, 11], high: [5.5, 12.5], gap: 0.2 },
    { z: -19, wide: [4, 8], high: [3.4, 6.4], gap: 0.34 },
  ]
  k.box([39, 0.1, -103], [360, 0.02, 200], '#2b2d33', { faces: 't', cell: 400 })
  rows.forEach(({ z, wide, high, gap }, row) => {
    const reach = (14.5 - z) * 0.95
    for (let x = -reach; x < 78 + reach;) {
      const w = wide[0] + rnd() * (wide[1] - wide[0])
      if (rnd() < gap) { x += w * 0.8; continue }
      const h = high[0] + rnd() ** 1.6 * (high[1] - high[0])
      const [d, ink, at] = [6 + rnd() * 5, inks[Math.floor(rnd() * inks.length)], z - rnd() * 7]
      // the material number says how big the windows are
      const of = row < 2 ? 'paving' : 'plaster'
      k.box([x + w / 2, h / 2, at], [w, h, d], ink, { of, cell: 200, faces: 'flrt' })
      const kind = rnd()
      if (row < 2 && kind > 0.45) k.box([x + w / 2, h * 1.06, at], [w * 0.62, h * 0.13, d * 0.7], ink, { of, cell: 200, faces: 'flrt' })
      if (row < 2 && kind > 0.8) k.put(new CylinderGeometry(0.12, 0.2, h * 0.24, 4), '#565c68', { at: [x + w / 2, h * 1.2, at], of: 'plain' })
      if (row >= 2 && kind > 0.35) { // the tank and the stair hut that every roof has
        k.put(new CylinderGeometry(0.75, 0.75, 1.3, 10), '#30343d', { at: [x + w * 0.3, h + 1.1, at] })
        k.box([x + w * 0.68, h + 0.9, at], [2.1, 1.8, 2], ink, { cell: 200, faces: 'flrt' })
      }
      if (row === 3 && kind < 0.35) k.put(new ConeGeometry(w * 0.72, 1.7, 4), '#7d4a3c', { at: [x + w / 2, h + 0.85, at], turn: [0, Math.PI / 4, 0] })
      x += w + rnd() * 1.6
    }
  })
  return k
}
