/** Where the visitor is on the page, a little behind the finger so it glides. One value for the picture and the words. */
let [at, speed, last, page] = [0, 0, 0, '']
/**
 * How eagerly it follows: nine tenths of the way take 3.9 / k seconds. A walk down the street may drift; a website on the
 * ride has to feel as if the finger held it.
 */
const EAGER: Record<string, number> = { '/websites': 26 }

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 0 at the top of the page, 1 at its end. Asking twice in one picture gives the same answer. */
export function glide(now: number) {
  if (now === last) return at
  const wait = (now - last) / 1000
  // the height without the address bar, which comes and goes on phones and must not move the street
  const room = document.documentElement.scrollHeight - document.documentElement.clientHeight
  const goal = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0
  // a new page, or one nobody looked at for a while, starts where it is
  if (page !== location.pathname || wait > 0.4 || calm()) { at = goal; speed = 0 } else {
    // a spring that settles without swinging past, worked out exactly, so slow and quick screens move alike
    const k = EAGER[page] ?? 11
    const [off, e] = [at - goal, Math.exp(-k * wait)]
    const push = (speed + k * off) * wait
    at = goal + (off + push) * e
    speed = (speed - k * push) * e
    if (Math.abs(goal - at) < 1e-6 && Math.abs(speed) < 1e-5) { at = goal; speed = 0 }
  }
  last = now
  page = location.pathname
  return at
}
