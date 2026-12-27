/** The walk through the stall market, measured in screens of scrolling. */
import { row, smooth } from '../scene/path.ts'

export const STALLS = 6
/** From the middle of one stall to the next, in metres. */
export const APART = 11
export const { centre, along, arrive } = row(STALLS, 0.9, 1.15)
export const LENGTH = centre(STALLS - 1) + 1.15
/** How long the words of a stall stay, before and after its centre. */
export const REACH = 0.4
/** 0 at the last stall, 1 back at the end of the hall. */
export const leave = (screens: number) => smooth(centre(STALLS - 1) + 0.3, LENGTH, screens)
