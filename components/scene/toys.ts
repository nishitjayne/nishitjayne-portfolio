/** Small models that turn up in more than one place. */
import { SphereGeometry } from 'three'
import type { Kit, Point } from './kit.ts'
import { rod, tube } from './parts.ts'
import { lathe, pipe, Skin, type Ink } from './skin.ts'

const BLACK: Ink = ['#0b0c0f']
/** A plain steel wheel with a cap on it, on a tyre with or without a white wall. */
export function steel(k: Kit, at: Point, r: number, wide: number, rim: number, cap: Ink, white = false) {
  const half = wide / 2
  k.inside({ at }, () => {
    lathe(k, [[rim, half - 0.02], [rim + 0.008, half - 0.004], [(rim + r) / 2, half], [r - 0.02, half - 0.012], [r - 0.003, half - 0.03], [r, half - 0.05], [r, -half + 0.04], [r - 0.02, -half], [0, -half]], BLACK)
    if (white) lathe(k, [[rim + 0.012, half + 0.001], [(rim + r) / 2 + 0.006, half + 0.003]], ['#d9d6cc'])
    lathe(k, [[rim * 0.5, half - 0.03], [rim * 0.62, half - 0.022], [rim * 0.78, half - 0.045], [rim * 0.9, half - 0.03], [rim, half - 0.006], [rim + 0.004, half - 0.014]], ['#8d9096', 'metal'], 26)
    for (let i = 0; i < 8; i++) k.box([Math.cos(i * 0.7854) * rim * 0.8, Math.sin(i * 0.7854) * rim * 0.8, half - 0.041], [rim * 0.14, rim * 0.3, 0.004], BLACK[0], { faces: 'f', cell: 9, turn: [0, 0, i * 0.7854], ghost: true })
    lathe(k, [[0, half + 0.012], [rim * 0.26, half + 0.007], [rim * 0.46, half - 0.012], [rim * 0.5, half - 0.034]], cap, 20)
  })
}

/** An auto rickshaw, looking to the right: 2635 x 1300 x 1700 mm, 2000 mm from axle to axle. */
export function rickshaw(k: Kit) {
  const [NIGHT, YELLOW, GLASS, CHROME]: Ink[] = [['#101217', 'lacquer'], ['#f3b31a', 'lacquer'], ['#151b24', 'glass'], ['#ccd0d6', 'chrome']]
  const [canvas, seat, khaki, skin] = ['#d99a16', '#7a2f2a', '#94835a', '#8a5a3c']
  // the nose: black below, yellow round the windscreen
  const nose = new Skin(k)
  nose.stretch({ cell: 0.12, edges: [0.3, 0, 0.5, 0.6, 0.5, 0.2], corners: [0, 0, 0.1, 0, 0], rings: [
    [[0.8, 0.3, 0], [0.77, 0.3, 0.22], [0.62, 0.3, 0.36], [0.5, 0.3, 0.41], [0.42, 0.3, 0.43]],
    [[0.97, 0.62, 0], [0.94, 0.62, 0.3], [0.8, 0.62, 0.5], [0.6, 0.62, 0.575], [0.42, 0.62, 0.6]],
    [[1.0, 0.96, 0], [0.975, 0.96, 0.34], [0.85, 0.96, 0.55], [0.62, 0.96, 0.62], [0.42, 0.96, 0.635]],
    [[0.965, 1.06, 0], [0.945, 1.06, 0.35], [0.83, 1.06, 0.555], [0.6, 1.06, 0.625], [0.42, 1.06, 0.64]],
    [[0.8, 1.55, 0], [0.785, 1.55, 0.36], [0.7, 1.55, 0.53], [0.55, 1.55, 0.595], [0.42, 1.55, 0.61]],
    [[0.68, 1.655, 0], [0.66, 1.65, 0.32], [0.58, 1.64, 0.46], [0.5, 1.63, 0.52], [0.42, 1.62, 0.54]],
  ] }, (u, v) => (v < 2 ? NIGHT : v < 3 || v > 4 ? YELLOW : u < 1.8 ? GLASS : u < 2.5 ? YELLOW : null))
  nose.patch('front', [[0, 0.93], [0.28, 0.95], [0.5, 0.91]], [[0, 0.68], [0.28, 0.73], [0.48, 0.78]], ['#1d1f24', 'metal'], { lift: 0.008 })
  nose.spot('front', [0.31, 0.843], 0.082, CHROME, { lift: 0.014 })
  nose.spot('front', [0.31, 0.843], 0.066, ['#ffeec4', 'glow'], { lift: 0.02 })
  nose.patch('front', [[0.38, 1.035], [0.53, 1.035]], [[0.38, 0.99], [0.53, 0.99]], ['#d9822b', 'glass'], { lift: 0.01 })
  nose.patch('front', [[-0.14, 1.055], [0.14, 1.055]], [[-0.14, 0.985], [0.14, 0.985]], ['#f0b91e'], { once: true, lift: 0.014 })
  for (let i = 0; i < 3; i++) nose.line('front', [[-0.09, 0.8 - i * 0.026], [0.09, 0.8 - i * 0.026]], 0.009, BLACK, { once: true, lift: 0.012 })
  nose.line('front', [[0.05, 1.08], [-0.16, 1.4]], 0.012, BLACK, { once: true, lift: 0.014 })
  // the tub at the back, its yellow band, the canvas over everything
  const tub = new Skin(k)
  tub.stretch({ cell: 0.12, edges: [0.3, 0, 0.6, 0.6], corners: [0, 0, 0, 0.1, 0, 0], rings: [
    [[-0.4, 0.4, 0.6], [-0.7, 0.42, 0.62], [-1.1, 0.42, 0.61], [-1.27, 0.42, 0.52], [-1.31, 0.42, 0.28], [-1.315, 0.42, 0]],
    [[-0.44, 0.66, 0.64], [-0.7, 0.66, 0.655], [-1.12, 0.66, 0.65], [-1.3, 0.66, 0.55], [-1.345, 0.66, 0.3], [-1.35, 0.66, 0]],
    [[-0.47, 0.88, 0.655], [-0.75, 0.88, 0.665], [-1.14, 0.88, 0.66], [-1.32, 0.88, 0.56], [-1.365, 0.88, 0.3], [-1.37, 0.88, 0]],
    [[-0.48, 0.97, 0.66], [-0.75, 0.97, 0.67], [-1.14, 0.97, 0.665], [-1.325, 0.97, 0.565], [-1.37, 0.97, 0.3], [-1.375, 0.97, 0]],
  ] }, (_, v) => (v < 2 ? NIGHT : YELLOW))
  for (let i = 0; i < 4; i++) tub.line('back', [[0.08, 0.8 - i * 0.05], [0.3, 0.8 - i * 0.05]], 0.02, BLACK, { lift: 0.005 })
  tub.patch('back', [[0.45, 0.82], [0.53, 0.82]], [[0.45, 0.62], [0.53, 0.62]], ['#ff3a20', 'glow'], { lift: 0.008 })
  for (const y of [0.56, 0.72]) tub.line('side', [[-0.5, y], [-1.1, y]], 0.01, ['#24262c', 'lacquer'], { lift: 0.004 })
  pipe(k, [[-1.2, 0.44, 0.66], [-1.37, 0.44, 0.5], [-1.385, 0.44, 0], [-1.37, 0.44, -0.5], [-1.2, 0.44, -0.66]], 0.014, YELLOW[0], { of: 'lacquer', steps: 2, wide: { way: [0, 1, 0], by: 3 } })
  const hood = new Skin(k)
  hood.stretch({ cell: 0.14, edges: [0.4, 0], rings: [
    [[-0.48, 0.972, 0.655], [-0.8, 0.972, 0.665], [-1.15, 0.972, 0.655], [-1.32, 0.972, 0.56], [-1.37, 0.972, 0.3], [-1.375, 0.972, 0]],
    [[-0.42, 1.52, 0.655], [-0.8, 1.52, 0.66], [-1.1, 1.52, 0.65], [-1.27, 1.52, 0.55], [-1.325, 1.52, 0.3], [-1.335, 1.52, 0]],
  ] }, () => [canvas, 'cloth'])
  hood.spot('back', [0, 1.28], 0.2, BLACK, { flat: 0.62, lift: 0.006 })
  hood.spot('back', [0, 1.28], 0.18, ['#46505c', 'glass'], { flat: 0.58, lift: 0.01 })
  hood.stretch({ cell: 0.14, edges: [0.5, 0, 0], corners: [0, 0, 0.3, 0, 0, 0, 0.1, 0, 0], rings: [
    [[0.7, 1.64, 0], [0.68, 1.632, 0.33], [0.55, 1.56, 0.6], [0.1, 1.5, 0.66], [-0.55, 1.5, 0.67], [-1.05, 1.5, 0.66], [-1.27, 1.5, 0.555], [-1.33, 1.5, 0.3], [-1.34, 1.5, 0]],
    [[0.62, 1.69, 0], [0.6, 1.685, 0.33], [0.48, 1.65, 0.545], [0.08, 1.655, 0.585], [-0.55, 1.66, 0.59], [-1.02, 1.65, 0.58], [-1.2, 1.64, 0.47], [-1.24, 1.64, 0.26], [-1.25, 1.64, 0]],
    [[0.5, 1.7, 0], [0.47, 1.702, 0], [0.38, 1.707, 0], [0.05, 1.72, 0], [-0.55, 1.725, 0], [-0.85, 1.715, 0], [-1.0, 1.7, 0], [-1.07, 1.69, 0], [-1.1, 1.685, 0]],
  ] }, () => [canvas, 'cloth'])
  hood.line('side', [[0.52, 1.565], [0.1, 1.512], [-1.05, 1.512]], 0.02, BLACK, { far: true })

  // floor, rails, seats
  k.box([-0.15, 0.36, 0], [1.3, 0.06, 1.18], '#24262b', { cell: 0.4 })
  for (const s of [-1, 1]) {
    k.box([0.01, 0.38, s * 0.6], [0.86, 0.09, 0.03], '#15171b', { of: 'metal', cell: 0.4 })
    rod(k, [0.02, 0.4, s * 0.615], [0.02, 1.52, s * 0.635], 0.014, '#17191d')
    pipe(k, [[0.71, 1.16, s * 0.6], [0.8, 1.17, s * 0.7], [0.78, 1.24, s * 0.74]], 0.008, '#17191d', { round: 6, steps: 2 })
    k.put(new SphereGeometry(1, 12, 8), '#17191d', { at: [0.775, 1.27, s * 0.745], scale: [0.03, 0.075, 0.055] })
  }
  for (const y of [0.62, 0.78, 0.94]) rod(k, [0.44, y, 0.61], [-0.44, y, 0.64], 0.011, '#c9921a')
  k.box([-0.86, 0.72, 0], [0.46, 0.14, 1.1], seat, { of: 'cloth' })
  k.box([-1.12, 1.05, 0], [0.1, 0.56, 1.1], seat, { of: 'cloth' })
  k.box([-0.02, 0.7, 0], [0.32, 0.1, 0.52], seat, { of: 'cloth' })
  k.box([-0.2, 0.92, 0], [0.05, 0.2, 0.5], seat, { of: 'cloth' })

  // the driver, in khaki, both hands on the bar
  const ball = (at: Point, scale: Point, color: string) => k.put(new SphereGeometry(1, 14, 10), color, { at, scale, of: color === khaki ? 'cloth' : 'plain' })
  ball([-0.02, 0.98, 0], [0.125, 0.27, 0.185], khaki)
  ball([0, 1.18, 0], [0.095, 0.075, 0.215], khaki)
  k.put(tube(0.05, 0.1, 10), skin, { at: [0.02, 1.28, 0] })
  ball([0.05, 1.405, 0], [0.095, 0.12, 0.09], skin)
  ball([0.03, 1.44, 0], [0.103, 0.105, 0.1], '#17130f')
  for (const s of [-1, 1]) {
    pipe(k, [[0, 1.19, s * 0.19], [0.17, 1.0, s * 0.27], [0.4, 1.03, s * 0.25]], (t) => 0.046 - t * 0.016, khaki, { of: 'cloth', steps: 3 })
    ball([0.43, 1.035, s * 0.25], [0.04, 0.035, 0.035], skin)
    pipe(k, [[0, 0.78, s * 0.1], [0.36, 0.8, s * 0.15], [0.42, 0.42, s * 0.14]], (t) => 0.075 - t * 0.022, '#4b4433', { of: 'cloth', steps: 3 })
  }
  rod(k, [0.62, 0.6, 0], [0.45, 1.02, 0], 0.022, '#24262b')
  pipe(k, [[0.42, 1.035, 0.33], [0.47, 1.03, 0], [0.42, 1.035, -0.33]], 0.014, '#17191d', { round: 6, steps: 3 })

  // three wheels, a guard over each
  steel(k, [1.02, 0.205, 0], 0.205, 0.1, 0.11, ['#9a9da3', 'metal'])
  for (const s of [-1, 1]) rod(k, [0.9, 0.52, s * 0.05], [1.02, 0.205, s * 0.066], 0.016, '#24262b')
  const arc = (x: number, from: number, to: number, r: number, z: number, y = 0.205) => Array.from({ length: 9 }, (_, i) => { const a = from + ((to - from) * i) / 8; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z] as Point })
  new Skin(k).stretch({ cell: 0.09, edges: [0, 0.3, 0], rings: [arc(1.02, 0.25, 2.5, 0.225, 0.085), arc(1.02, 0.25, 2.5, 0.262, 0.07), arc(1.02, 0.25, 2.5, 0.275, 0)] }, () => NIGHT)
  new Skin(k).stretch({ cell: 0.09, edges: [0, 0.4, 0], rings: [arc(-0.98, 0.1, 3.04, 0.245, 0.715), arc(-0.98, 0.1, 3.04, 0.275, 0.7), arc(-0.98, 0.1, 3.04, 0.285, 0.56)] }, () => NIGHT)
  for (const s of [1, -1]) k.inside({ scale: [1, 1, s] }, () => steel(k, [-0.98, 0.205, 0.62], 0.205, 0.1, 0.11, ['#9a9da3', 'metal']))
}
