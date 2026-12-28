'use client'
import dynamic from 'next/dynamic'
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { beside, type Box } from './scene/beside'
import type { SetName } from './scene/assemble'
import type { Go, Make, Stage } from './scene/stage'
import { openMail } from './MailDesk'
import { sampler } from './websites/sampler'

const SETS: Record<string, string> = { '/': 'street', '/websites': 'websites', '/mall': 'market' }
const load = () => import('./scene/stage')
const makers: Record<string, () => Promise<{ default: Make }>> = {
  street: () => import('./street/Scenery'),
  websites: () => import('./websites/Scenery'),
  market: () => import('./market/Scenery'),
}
/** Draws nothing. It makes the page itself ask for the code of its set, so that arrives while React is still waking up. */
const nothing = () => () => null
// and its shapes are put together beside all that
if (typeof window !== 'undefined' && SETS[location.pathname]) import('./scene/built').then(({ built }) => built(SETS[location.pathname] as SetName)).catch(() => {})
const ahead: Record<string, ComponentType> = {
  street: dynamic(() => Promise.all([import('./scene/stage'), import('./street/Scenery')]).then(nothing, nothing)),
  websites: dynamic(() => Promise.all([import('./scene/stage'), import('./websites/Scenery')]).then(nothing, nothing)),
  market: dynamic(() => Promise.all([import('./scene/stage'), import('./market/Scenery')]).then(nothing, nothing)),
}

const early = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * The 3D sets, one stage for the whole site. It stays in place while pages change, so a set that was built once comes
 * back at once. A shop shutter covers the very first load; walking into a shop fades through the shop's own colour.
 */
export function Theatre() {
  const path = usePathname()
  const router = useRouter()
  const set = SETS[path]
  const [Ahead] = useState(() => ahead[set]) // only for the page that was opened first
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const ring = useRef<HTMLSpanElement>(null)
  const stage = useRef<Stage>(null)
  const [open, setOpen] = useState('') // the set on show
  const [flat, setFlat] = useState(false) // no 3D on this device
  const [cover, setCover] = useState('')
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined)

  early(() => {
    let left = false
    let kinds: HTMLElement | undefined
    const lift = () => { kinds?.remove(); setCover(''); setOpen(set ?? '') }
    if (!set) { stage.current?.hide(); lift(); return }
    if (stage.current?.has(set)) { stage.current.show(set); lift(); return }
    const go: Go = (href, colour = '#0b1226') => {
      if (href.startsWith('mail:')) openMail(href.slice(5))
      else if (href.startsWith('https:')) window.open(href, '_blank', 'noopener')
      else if (href.startsWith('#')) document.getElementById(href.slice(1))?.scrollIntoView()
      else {
        router.prefetch(href)
        setCover(colour)
        setTimeout(() => router.push(href), 380)
      }
    }
    const hush = () => bubble.current?.removeAttribute('data-on')
    ;(async () => {
      try {
        // waking the graphics card holds everything up, so the first words are on the screen before that
        await new Promise((next) => { new PerformanceObserver(next).observe({ type: 'paint', buffered: true }); setTimeout(next, 500) })
        if (left) return
        if (set === 'websites') kinds = sampler()
        const { Stage } = await load()
        await document.fonts.ready // signs are painted with the letters of the page
        if (left) return
        const names = Object.fromEntries(Object.entries(makers).map(([name, get]) => [name, async (...a: Parameters<Make>) => (await get()).default(...a)]))
        stage.current ??= new Stage(canvas.current!, names, go, {
          point(text, x, y) {
            const el = label.current!
            el.toggleAttribute('data-on', !!text)
            if (!text) return
            if (el.textContent !== text) el.textContent = text
            el.style.translate = `${Math.min(x + 16, innerWidth - el.offsetWidth - 12)}px ${Math.min(y + 20, innerHeight - el.offsetHeight - 12)}px`
          },
          press(x, y) {
            const el = ring.current!
            el.style.translate = `${x}px ${y}px`
            el.animate(matchMedia('(prefers-reduced-motion: reduce)').matches ? { opacity: [1, 0] } : { opacity: [1, 0], scale: [0.35, 1] }, { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
          },
          say(line) {
            const el = bubble.current!
            hush()
            if (!line) return
            const [words, found] = line.split('\n')
            el.textContent = words
            if (found) el.dataset.found = found; else delete el.dataset.found
            void el.offsetWidth // so a second click pops again
            el.setAttribute('data-on', '')
            clearTimeout(quiet.current)
            quiet.current = setTimeout(hush, 2600)
          },
          move(thing) {
            const el = bubble.current!
            const taken: Box[] = [...document.querySelectorAll('.words[data-on] > *, .top > *')].map((t) => { const r = t.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } })
            const { x, y, side } = beside(thing, { w: el.offsetWidth, h: el.offsetHeight }, { w: innerWidth, h: innerHeight }, taken)
            el.style.translate = `${x}px ${y}px`
            el.dataset.side = side
          },
        })
        await stage.current.make(set)
        if (left) return
        stage.current.show(set)
        lift()
        Object.assign(window, { stage: stage.current })
      } catch (e) {
        console.warn('The street is shown as a picture here.', e)
        if (!left) { setFlat(true); lift() }
      }
    })()
    return () => { left = true; kinds?.remove(); hush() }
  }, [set, router])

  return (
    <>
      {Ahead && <Ahead />}
      <div className="theatre" data-set={set} data-flat={flat || undefined} aria-hidden>
        <canvas ref={canvas} />
        {flat && set && <picture><source media="(max-width: 640px), (max-aspect-ratio: 9/10)" srcSet={`/flat/${set}-tall.webp`} /><img src={`/flat/${set}-wide.webp`} alt="" /></picture>}
        <span className="ring" ref={ring} />
        <span className="point" ref={label} />
        <p className="bubble" ref={bubble} />
      </div>
      <div className="cover" data-on={cover ? '' : undefined} style={cover ? { background: cover } : undefined} aria-hidden />
      {set && <div className="shutter" data-up={open === set || cover ? '' : undefined} aria-hidden><b>Nishit Jain</b><i>full stack developer, Mumbai</i></div>}
    </>
  )
}
