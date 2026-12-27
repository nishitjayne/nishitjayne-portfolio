/** A walk past a row of places, measured in screens of scrolling. */
const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10) }

export const row = (stops: number, first: number, step: number) => ({
  centre: (stop: number) => first + step * stop,
  /** Which place the visitor is at: 2.5 is halfway between the third and the fourth. It slows down in front of each. */
  along(screens: number) {
    const s = Math.min(stops - 1, Math.max(0, (screens - first) / step))
    const i = Math.floor(s)
    const u = s - i
    return i + u + (smooth(0, 1, u) - u) * 0.6
  },
  /** 0 at the very top of the page, 1 once the visitor stands at the first place. */
  arrive: (screens: number) => smooth(0, first, screens),
})
