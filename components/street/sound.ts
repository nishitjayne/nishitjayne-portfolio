/**
 * What the street sounds like: short recordings of real things (the README says whose), heard as near or far as they
 * are, in the same rain and sun as the picture. It starts only when a visitor asks for it, presses the kettle or pets the cat.
 */
import { air } from '../scene/soft.ts'

/** The street keeps this up to date: where the visitor stands, how high above the road, and how far away the train is. */
export const ears = { at: 0, up: 0, train: 99 }
/** Set once somebody listens, so a tap on the bell can ring. */
export let ring = () => {}

const CHAI = -5.44
/** Each recording and its length in seconds. The file goes on for 0.2 more, so it can go round without a gap. */
const LONG = { birds: 24, night: 2.6, rain: 14, train: 4.6, steam: 8, purr: 4, meow: 1.3, mew: 0.6 }
type Name = keyof typeof LONG
const got: Partial<Record<Name, Promise<AudioBuffer>>> = {}
async function play(ctx: AudioContext, name: Name, to: AudioNode) {
  const buffer = await (got[name] ??= fetch(`/sound/${name}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)))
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

  // the shrine bell: a few tones that do not quite fit together, as in brass
  ring = () => {
    for (const [part, loud] of [[1, 0.09], [2.01, 0.05], [2.78, 0.04], [5.3, 0.02]]) {
      const [o, gain, at] = [new OscillatorNode(ctx, { frequency: 930 * part }), new GainNode(ctx, { gain: 0 }), ctx.currentTime]
      gain.gain.linearRampToValueAtTime(loud, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(1e-4, at + 2.6 / part ** 0.5)
      o.connect(gain).connect(out)
      o.start()
      o.stop(at + 2.6 / part ** 0.5)
    }
  }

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
