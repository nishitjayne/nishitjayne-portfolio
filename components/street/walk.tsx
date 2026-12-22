'use client'
import { Component, useEffect, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { ramp } from './plan'

/** If the 3D scene cannot be shown, everything else carries on without it. */
export class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

type Waking = 'asleep' | 'slow' | 'awake' | 'picture'

/**
 * How far the 3D scene has got: asleep while it loads, slow after seven seconds, awake once it draws,
 * or picture if this device cannot draw it. After fifteen seconds the shutter goes up whatever happens.
 */
export function useWaking(load: () => Promise<unknown>) {
  const [still, setStill] = useState<boolean | null>(null)
  const [state, setState] = useState<Waking>('asleep')
  const [tired, setTired] = useState(false)
  useEffect(() => {
    if (!canDraw()) return setState('picture')
    load().catch(() => setState('picture'))
    // signs are painted with the page's fonts, so those come first
    document.fonts.ready.then(() => setStill(matchMedia('(prefers-reduced-motion: reduce)').matches))
    const late = setTimeout(() => setState((s) => (s === 'asleep' ? 'slow' : s)), 7000)
    const later = setTimeout(() => setTired(true), 15000)
    return () => { clearTimeout(late); clearTimeout(later) }
  }, [load])
  return { still, state, tired, up: state === 'awake' || state === 'picture' || tired, fail: () => setState('picture'), ready: () => setState('awake') }
}

/** Where the visitor was on a page, kept for the rest of the visit, as a share of the way down. */
export const remember = (page: string, at?: number) => {
  const room = document.documentElement.scrollHeight - innerHeight
  if (room > 0) sessionStorage.setItem(`walk:${page}`, String(at ?? scrollY / room))
}
export const recall = (page: string) => sessionStorage.getItem(`walk:${page}`)

function canDraw() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

/**
 * Turns scrolling into walking. A mouse wheel moves in steps, so the walk speeds up and slows down
 * between them like something with weight. It runs whether or not the 3D scene has arrived.
 */
export function useWalk(progress: RefObject<number>, captions: RefObject<(HTMLElement | null)[]>, still: boolean, page: string) {
  // coming back from a shop or the market carries on from the same spot, unless a link asked for a place on purpose
  useEffect(() => {
    const was = Number(recall(page))
    if (!location.hash && was > 0) scrollTo({ top: was * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' })
    // the spot is noted on every click, before any link or shop can take the visitor elsewhere
    const note = () => remember(page)
    addEventListener('click', note, true)
    addEventListener('pagehide', note)
    return () => { removeEventListener('click', note, true); removeEventListener('pagehide', note) }
  }, [page])
  useEffect(() => {
    const start = performance.now()
    let last = start
    let speed = 0
    let shown = -1
    let frame = 0
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const room = document.documentElement.scrollHeight - innerHeight
      const target = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0
      let p = progress.current
      if (still || now - start < 500) p = target // coming back to the page starts where you left, not at the top
      else {
        // a critically damped spring: no jump when it starts, no bounce when it stops
        const pull = 2 / 0.34
        const x = pull * dt
        const fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
        const gap = p - target
        const push = (speed + pull * gap) * dt
        speed = (speed - pull * push) * fade
        p = target + (gap + push) * fade
        if (Math.abs(p - target) < 0.000005 && Math.abs(speed) < 0.00001) { p = target; speed = 0 }
      }
      progress.current = p
      if (p !== shown) {
        shown = p
        for (const el of captions.current) {
          if (!el) continue
          const from = Number(el.dataset.from)
          const to = Number(el.dataset.to)
          const seen = (from <= 0 ? 1 : ramp(p, from, from + 0.028)) * (to >= 1 ? 1 : 1 - ramp(p, to - 0.028, to))
          el.style.opacity = String(seen)
          el.style.transform = still ? '' : `translateY(${(1 - seen) * (p < (from + to) / 2 ? 24 : -24)}px)`
          el.style.visibility = seen < 0.02 ? 'hidden' : 'visible'
        }
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [progress, captions, still])
}

export type Caption = { from: number; to: number; trim: string; body: ReactNode }

/** The signboards that come and go along the walk; useWalk fades each one between its from and to. */
export function Captions({ list, els }: { list: Caption[]; els: RefObject<(HTMLElement | null)[]> }) {
  return list.map((c, i) => (
    <section key={i} className="caption" data-from={c.from} data-to={c.to} ref={(el) => { els.current[i] = el }} style={{ visibility: i ? 'hidden' : 'visible', '--trim': c.trim } as CSSProperties}>
      {c.body}
    </section>
  ))
}
