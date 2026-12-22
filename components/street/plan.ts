/** Where everything sits along the scroll, shared by the words and the scene. */
export const centre = (i: number) => 0.1 + i * 0.09375 // six shops, a house, the market and a plot, evenly spaced so the walk keeps one pace
export const REACH = 0.046875 // captions hand over halfway between two stops
export const HOME = 6 // his own house, after the six shops
export const MALL = 7 // the market next door, where the six stalls live
export const PLOT = centre(8) // the empty plot, in step with the rest
export const ROOM = 1366 // how far the street scrolls, in vh: .street is this plus one screen tall
export const FINALE = 0.955 // the camera has risen and the skyline is lighting up

export type Point = [number, number, number]

/** 0 before a, 1 after b, smooth between. Three.js has one too, but the words must not wait for it. */
export const ramp = (p: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** 0 at dusk, 1 at night. */
export const lateness = (p: number) => ramp(p, 0.2, 0.85)

/** The same random numbers on every visit, so the street never changes. */
export const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/**
 * A line drawn through [progress, value] points with no corners in it and no overshoot.
 * Points that are evenly spaced give an even pace: nothing parks and then rushes.
 */
export function through(points: [number, number][]) {
  const n = points.length
  const rise = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const slope = points.map((_, i) => {
    if (i === 0) return rise[0]
    if (i === n - 1) return 0
    const [a, b] = [rise[i - 1], rise[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (p: number) => {
    if (p <= points[0][0]) return points[0][1]
    if (p >= points[n - 1][0]) return points[n - 1][1]
    let i = 0
    while (points[i + 1][0] < p) i++
    const [x0, y0] = points[i]
    const [x1, y1] = points[i + 1]
    const w = x1 - x0
    const t = (p - x0) / w
    const u = 1 - t
    return y0 * (1 + 2 * t) * u * u + slope[i] * w * t * u * u + y1 * t * t * (3 - 2 * t) - slope[i + 1] * w * t * t * u
  }
}
