/** The walk down the street, measured in screens of scrolling. */
import { row, smooth } from '../scene/path.ts'

export const STOPS = 7
const STEP = 1.3
export const { centre, along, arrive } = row(STOPS, 1, STEP)
export const RISE = centre(STOPS - 1) + 1.45 // the camera has climbed over the roofs
export const LENGTH = RISE + 0.55
/** How long the words of a stop stay, before and after its centre. */
export const REACH = 0.44
/** 0 on the street, 1 above the roofs. */
export const climb = (screens: number) => smooth(centre(STOPS - 1) + 0.3, RISE, screens)
