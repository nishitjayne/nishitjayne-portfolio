/**
 * What the street sounds like. There are no recordings: one second of noise and a few plain tones are shaped into rain,
 * a train, crickets and a koel. It starts only when a visitor asks for it, and it hears the same rain and sun as the picture.
 */
import { air } from '../scene/soft.ts'

/** The street keeps this up to date: where the visitor stands, how high above the road, and how far away the train is. */
export const ears = { at: 0, up: 0, train: 99 }
/** Set once somebody listens, so a tap on the bell can ring. */
export let ring = () => {}

const CHAI = -5.44
const near = (far: number, reach: number) => Math.exp(-((far / reach) ** 2))

export function listen(ctx: AudioContext) {
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)

  const long = ctx.sampleRate * 3
  const noise = ctx.createBuffer(1, long, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < long; i++) data[i] = Math.random() * 2 - 1
  const stage = (from: AudioNode) => { const [gain, side] = [ctx.createGain(), ctx.createStereoPanner()]; gain.gain.value = 0; from.connect(gain).connect(side).connect(out); return { gain, side } }
  const hiss = (type: BiquadFilterType, freq: number, Q: number) => {
    const [source, filter] = [ctx.createBufferSource(), ctx.createBiquadFilter()]
    Object.assign(source, { buffer: noise, loop: true })
    Object.assign(filter, { type })
    filter.frequency.value = freq
    filter.Q.value = Q
    source.connect(filter)
    source.start(0, Math.random() * 3)
    return stage(filter)
  }
  const tone = (type: OscillatorType, freq: number) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; return o }
  /** One short note: up at once, then fading. */
  const note = (from: AudioNode, loud: number, at: number, fade: number, pan = 0) => {
    const { gain, side } = stage(from)
    side.pan.value = pan
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(loud, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(1e-4, at + fade)
    return at + fade
  }
  const sing = (type: OscillatorType, freq: number, loud: number, at: number, fade: number, pan = 0) => { const o = tone(type, freq); const end = note(o, loud, at, fade, pan); o.start(at); o.stop(end); return o }

  const city = hiss('lowpass', 190, 0.4)
  const drops = hiss('highpass', 2200, 0.3)
  const gutter = hiss('bandpass', 520, 0.5)
  const kettle = hiss('bandpass', 6200, 2.5)
  const train = hiss('lowpass', 240, 0.8)
  const cricket = tone('sine', 4350)
  const [chirp, beat] = [ctx.createGain(), tone('square', 17)]
  chirp.gain.value = 0.5
  beat.connect(chirp.gain)
  cricket.connect(chirp)
  const crickets = stage(chirp)
  crickets.side.pan.value = 0.4
  cricket.start()
  beat.start()

  ring = () => { for (const [part, loud] of [[1, 0.09], [2.01, 0.05], [2.78, 0.04], [5.3, 0.02]]) sing('sine', 930 * part, loud, ctx.currentTime, 2.6 / part ** 0.5) }

  let [koel, horn, clack] = [ctx.currentTime + 4, ctx.currentTime + 9, 0]
  setInterval(() => {
    if (ctx.state !== 'running') return
    const now = ctx.currentTime
    const [day, rain] = [air.day.value, air.rain.value]
    const set = ({ gain }: { gain: GainNode }, loud: number) => gain.gain.setTargetAtTime(loud, now, 0.25)
    out.gain.setTargetAtTime(0.9 - 0.45 * ears.up, now, 0.5)
    set(city, 0.16 + 0.1 * day)
    set(drops, rain * 0.05)
    set(gutter, rain * 0.09)
    const far = CHAI - ears.at
    set(kettle, 0.03 * near(far, 6))
    kettle.side.pan.setTargetAtTime(Math.max(-1, Math.min(1, far / 9)), now, 0.2)
    set(crickets, 0.006 * (1 - day) * (1 - 0.9 * rain) * (0.6 + 0.4 * Math.sin(now * 0.7)))
    const close = near(ears.train, 26)
    set(train, 0.5 * close)
    train.side.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, ears.train / 30)), now, 0.2)
    // wheels over the joint between two rails, twice for each car
    const joint = Math.floor(ears.train / 11.5)
    if (close > 0.02 && joint !== clack) for (const wait of [0, 0.13]) sing('triangle', 95, 0.35 * close, now + wait, 0.09, ears.train / 40)
    clack = joint
    // the koel calls by day, each time a little higher
    if (now > koel) {
      koel = now + 9 + Math.random() * 9
      if (day > 0.35 && rain < 0.3) for (let i = 0; i < 5; i++) {
        const [at, pitch] = [now + i * 0.72, 760 + i * 75]
        const o = sing('sine', pitch, 0.012 + i * 0.004, at, 0.5, -0.6)
        o.frequency.setValueAtTime(pitch, at)
        o.frequency.exponentialRampToValueAtTime(pitch * 1.42, at + 0.28)
      }
    }
    // it is still Mumbai
    if (now > horn) {
      horn = now + 14 + Math.random() * 20
      const pan = Math.random() * 1.6 - 0.8
      for (const wait of [0, 0.22]) for (const pitch of [415, 523]) sing('triangle', pitch, 0.014, now + wait, 0.17, pan)
    }
  }, 100)
}
