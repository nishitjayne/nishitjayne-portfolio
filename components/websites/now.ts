/** What the ride (Scenery.ts) and the page (Live.tsx) tell each other. */
export const ride = {
  /** which website faces the visitor; -1 before the first one does */
  seat: -1,
  /** the visitor walked into the screen */
  inside: false,
  /** the visitor stands still, in front of a website or of the title, so nobody notices when the computer is busy for a moment */
  rests: false,
  /** the box the real website is in. The ride keeps it exactly on the front screen */
  pane: null as HTMLElement | null,
  /** how far down the front website is, 0 to 1 */
  at: 0,
  turn: (_seat: number) => {},
  /** the visitor rests at this one, or is well down it: the moment for everything that holds the computer up, such as loading the next one */
  calm: (_seat: number) => {},
  step: () => {},
}

/** Lays a flat box of w by h over four corners (top left, top right, bottom right, bottom left), the way a camera sees it. */
export function pin(w: number, h: number, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: number[][]) {
  const [ax, ay, bx, by, sx, sy] = [x1 - x2, y1 - y2, x3 - x2, y3 - y2, x0 - x1 + x2 - x3, y0 - y1 + y2 - y3]
  const all = ax * by - bx * ay
  const [g, k] = [(sx * by - bx * sy) / all, (ax * sy - sx * ay) / all]
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1]
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join()})`
}
