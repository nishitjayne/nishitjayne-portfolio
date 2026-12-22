/** Where the market's stops sit along the scroll, shared by the words and the scene. */
export const FIRST = 0.14 // the first stall
export const STEP = 0.13 // from one stall to the next: the same pace as the street
export const stop = (i: number) => FIRST + i * STEP
export const LAST = stop(5)
export const REACH = STEP / 2 // captions hand over halfway between two stalls
export const RISEN = 0.94 // the camera has risen and the whole market is in view
