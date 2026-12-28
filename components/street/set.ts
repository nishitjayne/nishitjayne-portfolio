/**
 * The street: seven buildings and what stands between them, put together in plain code. Everything here stands still,
 * so its light is worked out once (npm run bake). What moves is in Scenery.ts.
 */
import { ConeGeometry } from 'three'
import { Kit, type Pieces } from '../scene/kit.ts'
import { lampPost, type Span } from '../scene/parts.ts'
import { between } from './between.ts'
import { shops } from './shops.ts'

/** How far one shop is from the next, in metres. */
export const GAP = 13
export const STOPS = 7
/** Which of them is the house. */
export const HOME = 5
/** Half the width of each building. */
export const wide = [2.45, 2.45, 2.45, 3.1, 3.1, 2.6, 3.1]
/** Where the street lamps stand. The one at the house makes room for the bicycle. */
export const posts = wide.map((w, i) => i * GAP + w + (i === HOME ? 0.42 : 0.72))
const FLOOR = 0.2 // the pavement
const EDGE = 2.7 // where the pavement ends and the road begins

/** Pavement, kerb and the low wall behind, from half a step before a shop to half a step after it. */
function pavement(k: Kit, from: number, to: number) {
  const [x, w] = [(from + to) / 2, to - from]
  k.box([x, FLOOR - 0.1, (EDGE - 2.8) / 2], [w, 0.2, EDGE + 2.8], '#77736d', { faces: 't', of: 'paving', cell: 0.32 })
  // the kerb, painted black and yellow like every kerb in the city
  const n = Math.round(w / 0.65)
  for (let i = 0; i < n; i++) k.box([from + (w * (i + 0.5)) / n, 0.105, EDGE + 0.09], [w / n, 0.21, 0.18], i % 2 ? '#b58f35' : '#33343a', { faces: 'ft', of: 'plaster', cell: 0.33 })
}

/** The wall along a gap, with a rounded top and posts. */
function fence(k: Kit, x: Span, z = -1.35) {
  const [m, w, color] = [(x[0] + x[1]) / 2, x[1] - x[0], '#a9927c']
  k.box([m, FLOOR + 0.55, z], [w, 1.1, 0.22], color, { of: 'plaster', faces: 'ft', cell: 0.3 })
  k.box([m, FLOOR + 1.14, z], [w, 0.09, 0.34], '#8b7a6a', { of: 'plaster', faces: 'ftb', cell: 0.4 })
  k.box([m, FLOOR + 0.1, z + 0.13], [w, 0.2, 0.08], '#6f655c', { of: 'plaster', faces: 'ft', cell: 0.4 })
  const n = Math.max(1, Math.round(w / 2.6))
  for (let i = 0; i <= n; i++) {
    const at = x[0] + (w * i) / n
    k.box([at, FLOOR + 0.66, z + 0.02], [0.34, 1.32, 0.34], color, { of: 'plaster', cell: 0.3 })
    k.box([at, FLOOR + 1.36, z + 0.02], [0.44, 0.08, 0.44], '#8b7a6a', { of: 'plaster', cell: 0.5 })
    k.put(new ConeGeometry(0.27, 0.16, 4), '#8b7a6a', { at: [at, FLOOR + 1.48, z + 0.02], turn: [0, Math.PI / 4, 0], of: 'plaster' })
  }
}

export default function street(): Pieces {
  const pieces: Pieces = {}
  const road = new Kit()
  road.box([GAP * 3, -0.1, EDGE + 8.18], [GAP * 7 + 30, 0.2, 16], '#3b3d42', { faces: 't', cell: 0.55 })
  pieces.road = road
  shops.forEach((build, i) => {
    const k = new Kit()
    const x = i * GAP
    const last = i === shops.length - 1
    pavement(k, x - (i ? GAP / 2 : 20), x + (last ? 24 : GAP / 2))
    k.inside({ at: [x, 0, 0] }, () => {
      build(k)
      between[i](k)
      const edge = wide[i] + 0.25
      if (i === HOME) fence(k, [-11.4, -1.6], -4.6) // further back: two cars stand in front of it
      else fence(k, [i ? wide[i - 1] + 0.25 - GAP : -20, -edge])
      if (last) fence(k, [edge + 0.8, 22])
      lampPost(k, posts[i] - x, 1.95)
    })
    pieces['shop' + i] = k
  })
  return pieces
}
