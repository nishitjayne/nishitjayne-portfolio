/** The ride through the website mall, measured in screens of scrolling. */
import { smooth } from '../scene/path.ts'

export const SEATS = 6
const ARRIVE = 1
/**
 * Each website goes by from its top to its end, in the order of `sites`. A long one gets a longer stretch, so all of them
 * pass at a pace that lets their own animations play: about three of their dots for one of the visitor's.
 */
const READ = [6, 3.4, 2.4, 4, 1.5, 1]
const HOLD = 0.08 // it stands still this long at its top and at its end
const TURN = 0.6 // then the next one comes round
const LEAVE = 1.1
export const LENGTH = ARRIVE + READ.reduce((a, b) => a + b) + (SEATS - 1) * TURN + LEAVE

export const from = (seat: number) => ARRIVE + READ.slice(0, seat).reduce((a, b) => a + b, 0) + TURN * seat
export const until = (seat: number) => from(seat) + READ[seat]
/** Which seat faces the visitor: 1.5 is halfway between the second and the third. */
export const turned = (screens: number) => { let seat = 0; for (let i = 1; i < SEATS; i++) seat += smooth(until(i - 1), from(i), screens); return seat }
export const arrive = (screens: number) => smooth(0, ARRIVE, screens)
export const leave = (screens: number) => smooth(until(SEATS - 1), LENGTH, screens)
/**
 * How far a website has scrolled, 0 to 1. Behind the visitor's back, more than a seat away, it goes up to its top again,
 * and the last two do so while the visitor steps back: whoever is through sees six first pages, and not six last ones.
 */
export const read = (seat: number, screens: number) => Math.min(1, Math.max(0, (screens - from(seat) - HOLD) / (READ[seat] - 2 * HOLD))) * (1 - smooth(1.2, 1.95, turned(screens) + 2 * leave(screens) - seat))
