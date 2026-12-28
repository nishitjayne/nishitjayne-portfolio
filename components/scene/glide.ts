import { from, LENGTH, SEATS, until } from '../websites/plan.ts'

/** Where the visitor is on the page, a little behind the finger so it glides. One value for the picture and the words. */
let [at, speed, last, page] = [0, 0, 0, '']
/**
 * How eagerly it follows: nine tenths of the way take 3.9 / k seconds. A walk down the street may drift; a website on the
 * ride has to feel as if the finger held it.
 */
const EAGER: Record<string, number> = { '/websites': 26 }

/**
 * Where a page goes from one thing to the next, 0 to 1. One pull of the wheel or a finger goes through one of them at most,
 * and not faster than TURN: the next website arrives, stands at its top, and waits for a pull of its own. Without this
 * the swing of the last pull turned the ride within a fifth of a second and ran down the next website as well.
 */
const BETWEEN: Record<string, number[][]> = { '/websites': Array.from({ length: SEATS }, (_, i) => [i ? until(i - 1) / LENGTH : 0, from(i) / LENGTH]) }
const [TURN, REST, QUIET, ENOUGH] = [0.85, 450, 140, 1300] // seconds for a turn; then ms: it stands at least so long, until nobody has pulled for so long, but whoever goes on and on waits no longer than that
let [hand, pulled, pressed] = [false, 0, -9999] // the visitor pulls; when they last did; when they last pressed something, for a link or the bar at the side may lead past all of them
let hold: { at: number; down: boolean; since: number } | undefined // where the pull ends
if (typeof window !== 'undefined') {
  for (const kind of ['wheel', 'touchmove']) addEventListener(kind, ({ timeStamp }) => { pulled = timeStamp; hand = timeStamp - pressed > 800 }, { passive: true })
  for (const kind of ['mousedown', 'click', 'keydown']) addEventListener(kind, ({ timeStamp }) => { pressed = timeStamp; hand = false; hold = undefined })
}

/** Where a pull to `goal` may lead for now. */
function stop(now: number, goal: number, room: number) {
  const near = 3 / room
  if (hold && (page !== location.pathname || (hold.down ? goal < hold.at - near : goal > hold.at + near))) hold = undefined // elsewhere, or back again
  if (!hold && hand && page === location.pathname) {
    const down = goal > at
    const part = down ? BETWEEN[page]?.find(([, b]) => at < b - near && goal > b) : BETWEEN[page]?.findLast(([a]) => at > a + near && goal < a)
    if (part) hold = { at: part[Number(down)], down, since: 0 }
  }
  if (!hold) return goal
  if (Math.abs(goal - hold.at) * room > 1) { pulled = now; scrollTo({ top: hold.at * room, behavior: 'instant' }) } // the page itself still swings on
  if (!hold.since && Math.abs(at - hold.at) < near) hold.since = now
  const stood = hold.since ? now - hold.since : 0
  const { at: end } = hold
  if (stood > ENOUGH || (stood > REST && now - pulled > QUIET)) hold = undefined
  return end
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 0 at the top of the page, 1 at its end. Asking twice in one picture gives the same answer. */
export function glide(now: number) {
  if (now === last) return at
  const gap = (now - last) / 1000
  const wait = Math.min(gap, 0.034) // after a stop it glides on from where it was. Making up for all of it in one picture was a jump: a ride that suddenly stood half turned
  // the height without the address bar, which comes and goes on phones and must not move the street
  const room = document.documentElement.scrollHeight - document.documentElement.clientHeight
  const goal = room > 0 ? stop(now, Math.min(1, Math.max(0, scrollY / room)), room) : 0
  // a new page, or one nobody looked at for a while, starts where it is
  if (page !== location.pathname || gap > 0.4 || calm()) { at = goal; speed = 0 } else {
    // a spring that settles without swinging past, worked out exactly, so slow and quick screens move alike
    const k = EAGER[page] ?? 11
    const [off, e] = [at - goal, Math.exp(-k * wait)]
    const push = (speed + k * off) * wait
    const next = goal + (off + push) * e
    speed = (speed - k * push) * e
    const part = hand && BETWEEN[page]?.find(([a, b]) => Math.min(at, next) < b && Math.max(at, next) > a)
    const most = part ? ((part[1] - part[0]) / TURN) * wait : 1
    if (Math.abs(next - at) > most) { at += Math.sign(next - at) * most; speed = 0 } else at = next
    if (Math.abs(goal - at) < 1e-6 && Math.abs(speed) < 1e-5) { at = goal; speed = 0 }
  }
  last = now
  page = location.pathname
  return at
}
