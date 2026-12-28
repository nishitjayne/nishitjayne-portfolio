/** What stands in the rooms of the house: chairs one could sit on, and a guitar one could play. x runs forward in all of them. */
import { CircleGeometry, RingGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { Kit, Point } from '../scene/kit.ts'
import { rod, tube } from '../scene/parts.ts'
import { Skin, pipe, type Ink } from '../scene/skin.ts'

const [BLACK, IRON]: Ink[] = [['#1a1b21', 'cloth'], ['#6d6f75', 'metal']]
/** One ring of a back that is hollow in front: how deep its middle, its sides, its edge, its shoulder and its spine lie, and how far out. */
const ring = (y: number, [middle, side, edge, shoulder, spine]: number[], out: number): Point[] => [[middle, y, 0], [side, y, out * 0.68], [edge, y, out], [shoulder, y, out * 0.76], [spine, y, 0]]

/** The keys of a keyboard, four rows with the long one in front, around this point. */
export function keys(k: Kit, [x, y, z]: Point, ink: string) {
  for (let row = 0; row < 4; row++) for (let n = 0; n < (row ? 12 : 8); n++) {
    const long = !row && n === 3
    k.box([x + (n - 5.5 + (row || n < 3 ? 0 : long ? 1.8 : 3.5)) * 0.0376, y, z + (1.5 - row) * 0.0376], [long ? 0.16 : 0.03, 0.014, 0.03], ink, { cell: 9, faces: 'tf', ghost: true })
  }
}

/** A chair on five castors, somebody has just got up from it: a racing seat with a stripe in its colour, or a plain one with a low back. */
export function chair(k: Kit, at: Point, turn: number, colour: string, racing = false) {
  const ink: Ink = [colour, 'cloth']
  k.inside({ at, turn: [0, Math.PI / 2 + turn, 0] }, () => {
    // the star with its castors, and the column under its rubber sleeve
    for (let i = 0; i < 5; i++) {
      const [c, s] = [Math.cos(i * 1.257), Math.sin(i * 1.257)]
      pipe(k, [[c * 0.03, 0.125, s * 0.03], [c * 0.16, 0.105, s * 0.16], [c * 0.29, 0.075, s * 0.29]], (t) => 0.014 - t * 0.004, IRON[0], { round: 7, steps: 2, wide: { way: [-s, 0, c], by: 1.7 } })
      k.put(tube(0.03, 0.045, 12), '#17181c', { at: [c * 0.29, 0.03, s * 0.29], turn: [Math.PI / 2, 0, 0], ghost: true })
    }
    k.put(tube(0.036, 0.12, 14), '#17181c', { at: [0, 0.18, 0] })
    k.put(tube(0.02, 0.18, 12), IRON[0], { at: [0, 0.3, 0], of: 'metal' })
    k.box([-0.03, 0.375, 0], [0.24, 0.03, 0.18], '#17181c', { cell: 9 })
    // the seat, with sides that hold on in a bend
    const plan = (y: number, by: number): Point[] => [[0.25 * by, y, 0], [0.225 * by, y, 0.18 * by], [0.02, y, 0.245 * by], [-0.19 * by, y, 0.2 * by], [-0.225 * by, y, 0]]
    new Skin(k).stretch({ cell: 0.06, edges: [0.6, 0.1, 0.2], rings: [plan(0.385, 0.86), plan(0.425, 1), plan(0.478, 0.93), [[0.2, 0.452, 0], [0.15, 0.45, 0], [0.01, 0.446, 0], [-0.14, 0.45, 0], [-0.19, 0.455, 0]]] }, (u, v) => (racing && v > 1 && v < 2 && u > 0.7 && u < 3 ? ink : racing ? BLACK : ink))
    const back = new Skin(k)
    if (racing) {
      back.stretch({ cell: 0.05, edges: [0, 0, 0.1, 0.2, 0, 0], rings: [
        ring(0.45, [-0.16, -0.13, -0.155, -0.2, -0.215], 0.18), ring(0.57, [-0.175, -0.11, -0.15, -0.215, -0.24], 0.215), ring(0.74, [-0.2, -0.125, -0.17, -0.245, -0.268], 0.242),
        ring(0.88, [-0.23, -0.19, -0.215, -0.268, -0.29], 0.175), ring(0.99, [-0.25, -0.232, -0.258, -0.3, -0.314], 0.148), [[-0.282, 1.075, 0], [-0.284, 1.079, 0], [-0.292, 1.082, 0], [-0.302, 1.08, 0], [-0.308, 1.076, 0]],
      ] }, (u, v) => (u > 0.8 && u < 3.35 && v > 0.25 && v < 2.75 ? ink : BLACK))
      back.line('back', [[0.045, 0.5], [0.062, 0.74], [0.036, 0.9], [0.03, 1.0]], 0.02, ink, { smooth: true })
      back.line('back', [[0.1, 0.955], [0.0, 0.94]], 0.012, ink) // where the belts would go
    } else {
      back.stretch({ cell: 0.05, rings: [
        ring(0.53, [-0.2, -0.165, -0.182, -0.215, -0.235], 0.17), ring(0.65, [-0.205, -0.16, -0.18, -0.225, -0.25], 0.212), ring(0.79, [-0.222, -0.182, -0.202, -0.246, -0.268], 0.215),
        ring(0.875, [-0.242, -0.218, -0.232, -0.262, -0.278], 0.165), [[-0.256, 0.915, 0], [-0.257, 0.917, 0], [-0.262, 0.919, 0], [-0.268, 0.917, 0], [-0.272, 0.915, 0]],
      ] }, () => ink)
    }
    pipe(k, [[-0.08, 0.375, 0], [-0.24, 0.385, 0], [-0.275, 0.47, 0], [-0.27, 0.62, 0]], 0.012, '#17181c', { round: 6, steps: 3, wide: { way: [0, 0, 1], by: 2.2 } })
    // two rests for the arms
    for (const s of [-1, 1]) {
      pipe(k, [[-0.02, 0.4, s * 0.2], [-0.03, 0.41, s * 0.275], [-0.03, 0.5, s * 0.292], [-0.02, 0.62, s * 0.292]], 0.011, '#17181c', { round: 6, steps: 3 })
      k.put(new SphereGeometry(1, 12, 8), '#17181c', { at: [0.02, 0.63, s * 0.288], scale: [0.13, 0.016, 0.042] })
    }
  })
}

/** An acoustic guitar on its stand: a top of spruce with a light edge, dark sides, a rose round the hole, frets that get closer as they should. */
export function guitar(k: Kit, at: Point, turn: number) {
  const deep = 0.047
  const shape = [[0, 0], [0.014, 0.085], [0.058, 0.156], [0.13, 0.187], [0.205, 0.17], [0.272, 0.123], [0.312, 0.116], [0.36, 0.131], [0.415, 0.139], [0.452, 0.118], [0.476, 0.066], [0.484, 0]]
  const [nut, bridge] = [0.85, 0.165]
  k.inside({ at, turn: [0, turn - Math.PI / 2, 0] }, () => {
    for (const s of [-1, 1]) pipe(k, [[-0.13, 0, s * 0.15], [-0.03, 0.045, s * 0.09], [0.07, 0.05, s * 0.075], [0.085, 0.085, s * 0.075]], 0.008, '#17181c', { round: 6, steps: 3 })
    k.inside({ at: [0, 0.055, 0], turn: [0, 0, 0.1] }, () => {
      new Skin(k).stretch({ cell: 0.045, corners: [0, 1, 1, 0], rings: shape.map(([y, z]) => [[deep, y, 0], [deep, y, z], [-deep, y, z], [-deep, y, 0]] as Point[]) }, (u) => (u < 1 ? ['#dfa35a', 'lacquer'] : ['#5f2f18', 'lacquer']))
      for (const s of [-1, 1]) pipe(k, shape.map(([y, z]): Point => [deep, y, z * s]), 0.0045, '#efdfba', { of: 'plain', round: 5, steps: 3, ghost: true })
      const face = (y: number) => ({ at: [deep + 0.002, y, 0] as Point, turn: [0, Math.PI / 2, 0] as Point, ghost: true })
      k.put(new CircleGeometry(0.047, 26), '#1b110b', face(0.33))
      k.put(new RingGeometry(0.047, 0.062, 26), '#46230f', face(0.33))
      k.put(new TorusGeometry(0.055, 0.0022, 4, 26), '#e6c790', face(0.33))
      k.box([deep + 0.007, bridge, 0], [0.012, 0.026, 0.155], '#2d1a10', { of: 'wood', cell: 9 })
      k.box([deep + 0.014, bridge + 0.004, 0], [0.004, 0.005, 0.08], '#efe6d0', { cell: 9, ghost: true })
      // the neck, the frets and the head
      pipe(k, [[0.034, 0.4, 0], [0.036, nut, 0]], 0.013, '#7a4322', { of: 'lacquer', round: 8, steps: 1, wide: { way: [0, 0, 1], by: 1.9 } })
      k.box([deep + 0.004, (nut + 0.385) / 2, 0], [0.01, nut - 0.385, 0.052], '#2a1810', { of: 'wood', cell: 0.3 })
      for (let i = 1; i < 16; i++) k.box([deep + 0.0095, nut - (nut - bridge) * (1 - 2 ** (-i / 12)), 0], [0.002, 0.0028, 0.05], '#d9cfae', { of: 'metal', cell: 9, ghost: true })
      k.box([deep + 0.009, nut, 0], [0.006, 0.006, 0.05], '#efe6d0', { cell: 9, ghost: true })
      k.inside({ at: [0.036, nut, 0], turn: [0, 0, 0.16] }, () => {
        k.box([0, 0.092, 0], [0.018, 0.176, 0.07], '#4a2513', { of: 'lacquer', cell: 9 })
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { rod(k, [-0.004, 0.045 + i * 0.05, s * 0.034], [-0.004, 0.045 + i * 0.05, s * 0.052], 0.003, '#c9b37a', { of: 'metal', ghost: true }); k.put(new SphereGeometry(1, 8, 6), '#e9dcc0', { at: [-0.004, 0.045 + i * 0.05, s * 0.06], scale: [0.006, 0.012, 0.01], ghost: true }) }
      })
      for (let i = 0; i < 6; i++) { const z = (i - 2.5) / 2.5; rod(k, [deep + 0.0165, bridge + 0.004, z * 0.03], [deep + 0.013, nut, z * 0.019], 0.0011, '#e9dcc0', { of: 'metal', ghost: true }) }
    })
  })
}
