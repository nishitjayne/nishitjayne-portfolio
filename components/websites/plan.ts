/** The ride through the website mall, measured in screens of scrolling. */
import { smooth } from '../scene/path.ts'

export const SEATS = 6
const ARRIVE = 1
const READ = 1.15 // each website scrolls from top to bottom
const TURN = 0.6 // then the next one comes round
const LEAVE = 1.1
export const LENGTH = ARRIVE + SEATS * READ + (SEATS - 1) * TURN + LEAVE

export const from = (seat: number) => ARRIVE + (READ + TURN) * seat
export const until = (seat: number) => from(seat) + READ
/** Which seat faces the visitor: 1.5 is halfway between the second and the third. */
export const turned = (screens: number) => { let seat = 0; for (let i = 1; i < SEATS; i++) seat += smooth(until(i - 1), from(i), screens); return seat }
/** How far a website has scrolled, 0 to 1. It holds still for a moment at its top and its end. */
export const read = (seat: number, screens: number) => Math.min(1, Math.max(0, ((screens - from(seat)) / READ - 0.06) / 0.88))
export const arrive = (screens: number) => smooth(0, ARRIVE, screens)
export const leave = (screens: number) => smooth(until(SEATS - 1), LENGTH, screens)
