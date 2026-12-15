'use client'
import { Component, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { EMAIL, GITHUB, LINKEDIN, projects } from '@/lib/projects'
import { FINALE, HOME, PLOT, REACH, centre, ramp } from './plan'

const load = () => import('./StreetScene')
if (typeof window !== 'undefined') load().catch(() => {}) // start fetching the scene while the words are being read
const StreetScene = dynamic(load, { ssr: false })

/** If the 3D street cannot be shown, its picture stays and everything else carries on. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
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

function canDraw() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

/**
 * Turns scrolling into walking. A mouse wheel moves in steps, so the walk speeds up and slows down
 * between them like something with weight. It runs whether or not the 3D street has arrived.
 */
function useWalk(progress: RefObject<number>, captions: RefObject<(HTMLElement | null)[]>, still: boolean) {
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

type Waking = 'asleep' | 'slow' | 'awake' | 'picture'

/** The words and a picture of the street come with the page. The living street fades in over the picture. */
export function Street() {
  const progress = useRef(0)
  const els = useRef<(HTMLElement | null)[]>([])
  const [still, setStill] = useState<boolean | null>(null)
  const [state, setState] = useState<Waking>('asleep')
  useWalk(progress, els, !!still)
  useEffect(() => {
    if (!canDraw()) return setState('picture')
    load().catch(() => setState('picture'))
    // shop signs are painted with the page's fonts, so those come first
    document.fonts.ready.then(() => setStill(matchMedia('(prefers-reduced-motion: reduce)').matches))
    const late = setTimeout(() => setState((s) => (s === 'asleep' ? 'slow' : s)), 7000)
    return () => clearTimeout(late)
  }, [])
  const captions = [
    { from: 0, to: centre(0) - REACH, body: <><h1>I built every shop on this street.</h1><p>I&rsquo;m Nishit, a full-stack developer in Mumbai. Come for a walk.</p></> },
    ...projects.map((p, i) => ({
      from: centre(i) - REACH, to: centre(i) + REACH,
      body: <><h2>{p.name}</h2><p>{p.shop}</p><Link className="btn" href={`/work/${p.slug}`} aria-label={`Step inside ${p.name}`}>Step inside</Link></>,
    })),
    { from: centre(HOME) - REACH, to: centre(HOME) + REACH, body: <><h2>And this is my place.</h2><p>The desk everything on this street was built at. Come in and I will tell you who I am.</p><div className="ways"><Link className="btn" href="/about">About me</Link><Link className="btn ghost" href="/about#resume">Resume</Link></div></> },
    { from: PLOT - REACH, to: PLOT + REACH, body: <><h2>This plot is free.</h2><p>Tell me what eats your time every week. I will build the thing that fixes it.</p><a className="btn" href={`mailto:${EMAIL}`}>Claim the plot</a></> },
    { from: FINALE + 0.01, to: 1, body: <><h2>Even the city agrees.</h2><div className="ways"><a className="btn" href={`mailto:${EMAIL}`}>Email me</a><a className="btn ghost" href={LINKEDIN}>LinkedIn</a><a className="btn ghost" href={GITHUB}>GitHub</a></div></> },
  ]
  return (
    <div className={`street ${state}`}>
      {/* places to jump to: the top of the street, and the house, where its caption is fully shown */}
      <span id="start" className="stop" />
      <span id="home" className="stop" style={{ top: `${centre(HOME) * 1220}vh` }} />
      <div className="sky" aria-hidden>
        <div className="night" />
        {still !== null && state !== 'picture' && (
          <Guard onFail={() => setState('picture')}><StreetScene progress={progress} still={still} onReady={() => setState('awake')} /></Guard>
        )}
        <picture className="poster">
          <source media="(max-width: 640px), (max-aspect-ratio: 21/20)" srcSet="/street-tall.webp" />
          <img src="/street-wide.webp" alt="" fetchPriority="high" />
        </picture>
      </div>
      <div className="waking" role="status">
        <span className="bulbs" aria-hidden>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</span>
        <span>{state === 'slow' ? 'Slow connection, nearly open' : 'Opening the shops'}</span>
      </div>
      {captions.map((c, i) => (
        <section key={i} className="caption" data-from={c.from} data-to={c.to} ref={(el) => { els.current[i] = el }} style={{ visibility: i ? 'hidden' : 'visible' }}>
          {c.body}
        </section>
      ))}
    </div>
  )
}
