export type Box = { x: number; y: number; w: number; h: number }
type Size = { w: number; h: number }

const over = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Where a bubble goes so that it covers neither the thing that spoke nor the words on the page: above it, beside it or below it. */
export function beside(thing: Box, bubble: Size, screen: Size, taken: Box[] = [], gap = 10, edge = 12) {
  const [cx, cy] = [thing.x + thing.w / 2, thing.y + thing.h / 2]
  const x = Math.min(Math.max(edge, cx - bubble.w / 2), screen.w - bubble.w - edge)
  const y = Math.min(Math.max(edge, cy - bubble.h / 2), screen.h - bubble.h - edge)
  const ways = [
    { side: 'above', x, y: thing.y - gap - bubble.h },
    { side: 'right', x: thing.x + thing.w + gap, y },
    { side: 'left', x: thing.x - gap - bubble.w, y },
    { side: 'below', x, y: thing.y + thing.h + gap },
    // squeezed in beside the words: then over or under them
    ...taken.flatMap((t) => [{ side: 'above', x, y: t.y - gap - bubble.h }, { side: 'below', x, y: t.y + t.h + gap }]),
  ]
  const inside = (p: { x: number; y: number }) => p.x >= edge && p.y >= edge && p.x + bubble.w <= screen.w - edge && p.y + bubble.h <= screen.h - edge
  const free = (p: { x: number; y: number }) => ![thing, ...taken].some((t) => over({ ...p, ...bubble }, t))
  // a thing bigger than the screen leaves no room beside it, then the middle will do
  return ways.find((p) => inside(p) && free(p)) ?? ways.find(inside) ?? { side: 'middle', x, y }
}
