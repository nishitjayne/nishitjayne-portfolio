/** The gaming room on the top floor of the house: two PCs side by side, a PlayStation on the wall, and light in two colours. */
import { Color, SphereGeometry, TorusGeometry } from 'three'
import type { Kit, Point } from '../scene/kit.ts'
import { frame, louvre, plant, rod, tube, wall } from '../scene/parts.ts'
import { pipe } from '../scene/skin.ts'
import { chair, keys } from './home.ts'

/** The three screens: the middle of each, and how large it is. What runs on them is in screens.ts. */
export const GAMES: { at: Point; size: [number, number] }[] = [
  { at: [-1.5, 4.61, -1.97], size: [1.0, 0.5625] },
  { at: [-0.3, 4.61, -1.97], size: [1.0, 0.5625] },
  { at: [1.34, 4.67, -2.32], size: [1.4, 0.7875] },
]
/** The wide window, and the posts that divide it, one part for each screen. */
export const OPEN: [number, number, number, number] = [-2.15, 2.15, 3.75, 5.1]
export const POSTS = [-0.79, 0.45]
const [PINK, CYAN] = ['#ff3a97', '#22c8ff']
const FLOOR = 3.42

/** A game pad: two grips and a bar. */
const pad = (k: Kit, at: Point, turn: number) => k.inside({ at, turn: [0, turn, 0] }, () => {
  k.box([0, 0, 0], [0.11, 0.032, 0.062], '#e2e2e6', { cell: 9 })
  for (const s of [-1, 1]) { k.put(new SphereGeometry(0.034, 10, 8), '#e2e2e6', { at: [s * 0.062, -0.002, 0.018], scale: [0.85, 0.6, 1.4] }); k.put(tube(0.011, 0.02, 8), '#3a3f4e', { at: [s * 0.03, 0.022, 0.014], ghost: true }) }
})

export function den(k: Kit, white: string, blue: string) {
  const [desk, back] = [4.15, -2.4]
  wall(k, [-2.6, 2.6], [3.35, 5.35], 0, '#b7c3c9', { holes: [OPEN] })
  frame(k, OPEN, 0, white, { bar: 0.09, deep: 0.06, sill: true })
  for (const x of POSTS) k.box([x, 4.425, -0.03], [0.055, 1.35, 0.07], white, { of: 'wood', cell: 0.4 })
  for (const s of [-1, 1]) louvre(k, s * 2.17, [OPEN[2], OPEN[3]], s * 0.42, 0.05, blue, s * -0.2)
  for (const [x, bloom] of [[-2.03, '#e8e0d0'], [POSTS[0], '#d5476a'], [POSTS[1], '#d5476a'], [2.03, '#e8e0d0']] as const) plant(k, [x, OPEN[2], 0.07], 0.46, { seed: Math.round(x * 10) + 40, leaf: '#4d7d44', bloom })

  // dark walls, so the light shows
  k.box([0, 4.36, back - 0.05], [4.72, 1.9, 0.1], '#6a6c90', { faces: 'f', cell: 0.13 })
  for (const s of [-1, 1]) k.box([s * 2.41, 4.36, -1.32], [0.1, 1.9, 2.16], '#6a6c90', { faces: s < 0 ? 'r' : 'l', cell: 0.2 })
  k.box([0, 5.29, -1.32], [4.72, 0.1, 2.16], '#54567a', { faces: 'b', cell: 0.18 })
  k.box([0, FLOOR - 0.05, -1.32], [4.72, 0.1, 2.16], '#4a3430', { faces: 't', of: 'wood', cell: 0.3 })
  // rings of light on the ceiling, from pink over white to blue
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - (row % 2); i++) {
    const x = -2.02 + (i + (row % 2) / 2) * 0.81
    const t = (x + 2.02) / 4.05
    const ink = new Color('#ff6fb5').lerp(new Color('#eef0ff'), Math.min(1, t * 2)).lerp(new Color('#58d2ff'), Math.max(0, t * 2 - 1))
    k.put(new TorusGeometry(0.44, 0.012, 4, 6), `#${ink.getHexString()}`, { at: [x, 5.225, -2.0 + row * 0.7], turn: [Math.PI / 2, 0, Math.PI / 6], of: 'glow', ghost: true })
  }
  for (const [x, ink] of [[-1.2, '#ffb3d8'], [1.2, '#a9dcff']] as const) k.lamp({ at: [x, 5.2, -1.3], color: ink, power: 4, across: [1.0, 0, 0], up: [0, 0, 0.8] })

  // the screens, each with a strip of light behind it and its own light in front
  GAMES.forEach(({ at: [x, y, z], size: [w, h] }, i) => {
    k.box([x, y, z - 0.026], [w + 0.04, h + 0.04, 0.05], '#0e0f13', { cell: 9 })
    k.lamp({ at: [x, y, z - 0.055], color: [PINK, CYAN, CYAN][i], power: [2.6, 2.6, 0.5][i], across: [-w * 0.46, 0, 0], up: [0, h * 0.4, 0] })
    k.lamp({ at: [x, y, z + 0.02], color: ['#ffdca8', '#a8f0ea', '#b4f09a'][i], power: [2.2, 2.2, 3.4][i], across: [w / 2, 0, 0], up: [0, h / 2, 0] })
    if (i === 2) return
    k.box([x, 4.34, z - 0.09], [0.06, 0.38, 0.04], '#24262c', { cell: 9 })
    for (const s of [-1, 1]) rod(k, [x, desk + 0.014, z - 0.12], [x + s * 0.2, desk + 0.01, z + 0.13], 0.011, '#24262c')
    // a mat, a keyboard with lights under its keys, a mouse
    k.box([x + 0.05, desk + 0.003, -1.78], [0.94, 0.006, 0.24], ['#3c1f3c', '#153a48'][i], { of: 'cloth', faces: 'tf', cell: 0.16 })
    for (let n = 0; n < 7; n++) k.box([x - 0.258 + n * 0.066, desk + 0.013, -1.78], [0.066, 0.012, 0.155], `#${new Color().setHSL((0.86 + n * 0.11 + i * 0.3) % 1, 1, 0.6).getHexString()}`, { of: 'glow', cell: 9, faces: 'tf', ghost: true })
    keys(k, [x - 0.06, desk + 0.026, -1.7784], '#1b1c22')
    k.put(new SphereGeometry(0.04, 12, 8), '#e6e6ea', { at: [x + 0.36, desk + 0.014, -1.77], scale: [0.72, 0.5, 1.15] })
    // the computer: three fans with a ring of light each
    const tower = [-2.2, 0.36][i]
    k.box([tower, desk + 0.225, -2.08], [0.2, 0.45, 0.42], '#15161b', { cell: 0.3 })
    for (let n = 0; n < 3; n++) {
      k.put(new TorusGeometry(0.052, 0.0075, 5, 20), [[CYAN, '#8a7bff', PINK], [PINK, '#8a7bff', CYAN]][i][n], { at: [tower, desk + 0.085 + n * 0.14, -1.868], of: 'glow', ghost: true })
      for (let s = 0; s < 3; s++) k.box([tower, desk + 0.085 + n * 0.14, -1.869], [0.094, 0.014, 0.004], '#3a3c4a', { cell: 9, faces: 'f', turn: [0, 0, s * 1.047 + n], ghost: true })
    }
    k.lamp({ at: [tower, desk + 0.225, -1.8], color: [CYAN, PINK][i], power: 0.35, r: 0.06 })
  })
  // the desk, with a line of light under its edge
  k.box([-0.92, desk - 0.025, -2.02], [2.86, 0.05, 0.74], '#2a2b35', { of: 'wood', cell: 0.16 })
  k.box([-0.92, desk - 0.056, -1.656], [2.82, 0.012, 0.012], PINK, { of: 'glow', cell: 9, faces: 'fb', ghost: true })
  for (const x of [-2.3, 0.46]) k.box([x, (FLOOR + desk) / 2, -2.02], [0.05, desk - FLOOR - 0.05, 0.66], '#1d1e25', { cell: 0.3 })
  // a headset on its stand, a glass of chai, a cold drink
  rod(k, [-0.9, desk, -1.96], [-0.9, desk + 0.33, -1.96], 0.009, '#55575f')
  k.put(tube(0.05, 0.012, 14), '#24262c', { at: [-0.9, desk + 0.006, -1.96] })
  pipe(k, [[-0.98, desk + 0.2, -1.95], [-0.972, desk + 0.3, -1.95], [-0.9, desk + 0.355, -1.95], [-0.828, desk + 0.3, -1.95], [-0.82, desk + 0.2, -1.95]], 0.012, '#e6e6ea', { round: 6, of: 'plain' })
  for (const s of [-1, 1]) {
    k.put(tube(0.046, 0.034, 14), '#24262c', { at: [-0.9 + s * 0.08, desk + 0.17, -1.95], turn: [0, 0, Math.PI / 2] })
    k.put(new TorusGeometry(0.034, 0.005, 5, 16), CYAN, { at: [-0.9 + s * 0.099, desk + 0.17, -1.95], turn: [0, Math.PI / 2, 0], of: 'glow', ghost: true })
  }
  k.put(tube(0.024, 0.075, 10, 0.03), '#b5743a', { at: [-2.04, desk + 0.038, -1.72] })
  k.put(tube(0.028, 0.12, 12), '#2456c4', { at: [0.2, desk + 0.06, -1.72], of: 'metal' })

  // the television, the console beside it, two pads and a few games
  k.box([1.34, 3.71, -2.16], [1.96, 0.58, 0.44], '#4a3430', { of: 'wood', cell: 0.3 })
  k.box([1.34, 4.215, -2.31], [0.8, 0.05, 0.08], '#15161b', { cell: 0.4 })
  k.inside({ at: [2.17, 4.0, -2.08], turn: [0, 0.5, 0] }, () => {
    k.box([0, 0.19, 0], [0.05, 0.37, 0.24], '#101116', { cell: 9 })
    for (const s of [-1, 1]) {
      k.put(new SphereGeometry(1, 20, 14), '#ececf0', { at: [s * 0.034, 0.195, 0], scale: [0.017, 0.215, 0.16] })
      k.box([s * 0.021, 0.2, 0.123], [0.006, 0.33, 0.004], '#3aa0ff', { of: 'glow', faces: 'f', cell: 9, ghost: true })
    }
  })
  k.lamp({ at: [2.12, 4.2, -1.88], color: '#3aa0ff', power: 0.25, r: 0.04 })
  pad(k, [1.0, 4.02, -2.02], 0.3)
  pad(k, [1.32, 4.02, -2.0], -0.35)
  for (let i = 0; i < 6; i++) k.box([0.62, 4.008 + i * 0.015, -2.08], [0.135, 0.013, 0.17], i % 3 === 1 ? '#e6e6ea' : '#2456c4', { cell: 9, turn: [0, 0.2 + (i % 2) * 0.12, 0] })

  // good game, in neon
  for (const x of [-1.62, -1.38]) pipe(k, ([[0.062, 0.058], [0, 0.088], [-0.066, 0.06], [-0.088, 0], [-0.066, -0.06], [0, -0.088], [0.068, -0.058], [0.078, -0.004], [0.016, -0.004]] as const).map(([a, b]): Point => [x + a, 5.09 + b, back + 0.03]), 0.0085, '#ff6fb5', { of: 'glow', round: 6, ghost: true, steps: 3 })
  k.lamp({ at: [-1.5, 5.09, back + 0.09], color: PINK, power: 0.35, r: 0.05 })

  chair(k, [-0.96, FLOOR, -1.42], 0.32, '#b3234b', true)
  chair(k, [0.72, FLOOR, -1.38], -0.62, '#1f8a98', true)
}
