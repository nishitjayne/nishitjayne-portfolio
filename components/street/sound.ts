/**
 * What the street sounds like: short recordings of real things (the README says whose), heard as near or far as they
 * are, in the same rain and sun as the picture. Nothing starts by itself: a visitor turns it on, or presses the thing that makes it.
 */
import { air } from '../scene/soft.ts'

/** The street keeps this up to date: where the visitor stands, how high above the road, and how far away the train is. */
export const ears = { at: 0, up: 0, train: 99 }

const CHAI = -5.44
/** Each recording and its length in seconds. The file goes on for 0.2 more, so it can go round without a gap. */
export const LONG = { birds: 24, night: 2.6, rain: 14, train: 4.6, steam: 8, purr: 4, meow: 1.3, mew: 0.6, engine: 4.6, supra: 3.6, gtr: 4, horn: 0.8, bell: 2.8, cycle: 1.3, shot: 0.6, kick: 0.3, cheer: 4 }
type Name = keyof typeof LONG
const got: Partial<Record<Name, Promise<AudioBuffer>>> = {}
/** Fetches one ahead of time, for what has to be heard at once. */
export const fetched = (name: Name) => (got[name] ??= fetch(`/sound/${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => new OfflineAudioContext(1, 1, 32000).decodeAudioData(b)))
async function play(ctx: AudioContext, name: Name, to: AudioNode) {
  const buffer = await fetched(name)
  const source = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: 0.1, loopEnd: 0.1 + LONG[name] })
  source.connect(to)
  source.start(0, 0.1)
  return source
}

let ear: AudioContext | undefined // of the sound button
let own: AudioContext | undefined
const last: Partial<Record<Name, AudioParam>> = {}
/** One sound for one touch, `full` seconds long before it fades. Whoever turned the sound off again does not hear it. */
async function once(name: Name, loud: number, full: number, fade: number) {
  const ctx = ear ?? (own ??= new AudioContext())
  if (ctx === ear && ctx.state !== 'running') return
  const gain = new GainNode(ctx, { gain: 0 })
  gain.connect(ctx.destination)
  const source = await play(ctx, name, gain).catch(() => null)
  const at = ctx.currentTime
  last[name]?.cancelScheduledValues(at).setTargetAtTime(0, at, 0.07) // touched again: the new one takes over
  last[name] = gain.gain
  gain.gain.setTargetAtTime(loud, at, name === 'steam' ? 0.07 : 0.01)
  gain.gain.setTargetAtTime(0, at + full, fade)
  source?.stop(at + full + fade * 6)
}
/** The kettle lets off steam. */
export const hiss = () => once('steam', 0.9, 1.1, 0.5)
/** A petted cat purrs, and when it has something to say it meows as well. */
export const purr = (said: string) => {
  once('purr', 0.8, 2.6, 0.4)
  if (said === 'Meow.') once('meow', 0.5, 1.3, 0.01)
  if (said === 'Excuse me?') once('mew', 0.5, 0.6, 0.01)
}
/** The starter turns, three cylinders catch, and somebody opens the throttle once. */
export const start = () => once('engine', 0.9, 4.5, 0.02)
/** A Supra against its rev limiter, and a GT-R pulled through a gear. */
export const rev = (car: 'supra' | 'gtr') => once(car, 0.8, LONG[car] - 0.05, 0.02)
export const honk = () => once('horn', 0.35, 0.8, 0.01)
export const ring = () => once('bell', 0.5, 2.6, 0.1)
export const tring = () => once('cycle', 0.4, 1.2, 0.05)
/** In the games upstairs: quietly, they come out of a headset. */
export const shot = () => once('shot', 0.22, 0.4, 0.05)
export const kick = () => once('kick', 0.6, 0.25, 0.01)
export const cheer = () => once('cheer', 0.4, 2, 0.5)

export function listen(ctx: AudioContext) {
  ear = ctx
  const out = new GainNode(ctx, { gain: 0 })
  out.connect(ctx.destination)
  const bed = (name: Name) => {
    const [gain, side] = [new GainNode(ctx, { gain: 0 }), new StereoPannerNode(ctx)]
    gain.connect(side).connect(out)
    play(ctx, name, gain).catch(() => {}) // one sound less
    return { gain: gain.gain, pan: side.pan }
  }
  const [birds, night, rain, train, kettle] = [bed('birds'), bed('night'), bed('rain'), bed('train'), bed('steam')]

  setInterval(() => {
    if (ctx.state !== 'running') return
    const [day, wet, far, now] = [air.day.value, air.rain.value, CHAI - ears.at, ctx.currentTime]
    const near = (away: number, reach: number) => Math.exp(-((away / reach) ** 2))
    const side = (v: number) => Math.max(-0.9, Math.min(0.9, v))
    for (const [what, value] of [
      [out.gain, 0.9 - 0.45 * ears.up],
      [birds.gain, 0.55 * day * (1 - 0.8 * wet)],
      [night.gain, 0.22 * (1 - day) * (1 - 0.9 * wet)],
      [rain.gain, 0.8 * wet],
      [train.gain, 0.8 * near(ears.train, 26)],
      [train.pan, side(ears.train / 30)],
      [kettle.gain, 0.1 * near(far, 6)],
      [kettle.pan, side(far / 9)],
    ] as const) what.setTargetAtTime(value, now, 0.25)
  }, 100)
}
