'use client'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ride } from './websites/now'
import { LENGTH, until } from './websites/plan'

type Site = { slug: string; name: string; href?: string }
/** Room for three websites at a time: this one, the next, and the last one for the way back. */
const roomy = typeof window !== 'undefined' && innerWidth > 900 && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData

/**
 * A website that waits draws itself once while the visitor rests, `left` tenths of a second in all: behind the one in
 * front, and the first one behind the title. Its first drawings can hold everything up for that long, and did so on arrival.
 */
const rehearse = (site: HTMLIFrameElement, left: number) => {
  const waits = left > 0 && site.isConnected && !('front' in site.dataset)
  site.toggleAttribute('data-draws', waits && ride.rests)
  if (waits) setTimeout(rehearse, 100, site, left - Number(ride.rests))
}

/**
 * The real websites on the merry-go-round. The one in front runs inside its screen and scrolls along with the ride: each
 * site listens for that (a line in its index.html) and answers when it is ready. Until then a still picture of it is seen.
 * The next one loads, and the last but one goes, in a calm moment: while the visitor rests, or is halfway down this one.
 * Doing it when a website had just come made its first steps stutter. Until its turn a website stands outside the box,
 * where the browser does not let it draw, but for a rehearsal. The first one, SpaceGrow, has the longest: it needs more
 * than two seconds to wake up. Stepping in hands the website to the visitor, to scroll and to press. Our own page (Golden Doors) is shut off from this address, so the browser gives it a thread of its own
 * like the others; sharing one made the ride stutter.
 */
export function Live({ sites }: { sites: Site[] }) {
  const box = useRef<HTMLDialogElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const [seat, setSeat] = useState(-2) // -1: the ride is on show, and the first website may load
  const [calm, setCalm] = useState(-2) // the one that was in front in the last calm moment
  const [inside, setInside] = useState(false)
  const [alone, setAlone] = useState(false) // from the way in until the first calm moment outside: the websites after this one are gone
  const [ready, setReady] = useState<Record<string, true>>({})
  const front = sites[seat]

  useEffect(() => {
    ride.pane = pane.current
    ride.turn = (to) => { setSeat(to); if (to < 0) setCalm(to) }
    ride.calm = (to) => { setCalm(to); setAlone(false) }
    ride.step = () => {
      const el = box.current!
      const last = sites.findLastIndex((s) => document.getElementById(s.slug)!.offsetTop <= scrollY + innerHeight * 0.6)
      if (ride.seat < 0) setSeat(Math.max(0, last)) // no 3D here: whichever the words are about
      if (el.open) el.close()
      el.showModal()
      ride.inside = true
      setInside(true)
      setAlone(true)
    }
    const heard = (e: MessageEvent) => {
      const from = [...pane.current!.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source)
      if (e.data !== 'ride' || !from) return
      from.contentWindow!.postMessage({ ride: 'front' in from.dataset ? ride.at : 0 }, '*')
      setTimeout(() => { setReady((was) => ({ ...was, [from.dataset.slug!]: true })); rehearse(from, from.dataset.slug === sites[0].slug ? 30 : 10) }, 350) // the one in front has drawn itself at the right height by then
    }
    addEventListener('message', heard)
    return () => { removeEventListener('message', heard); Object.assign(ride, { pane: null, seat: -1, inside: false, rests: false, turn: () => {}, calm: () => {}, step: () => {} }) }
  }, [sites])

  /** Out again. The box stays, so the website does not have to load a second time. Whoever has `read` it to its end comes out there, and the ride turns to the next one as they scroll on. */
  const out = (read = false) => {
    if (!ride.inside) return
    const { scrollHeight, clientHeight } = document.documentElement
    if (read) scrollTo({ top: (until(seat) / LENGTH) * (scrollHeight - clientHeight), behavior: 'instant' })
    ride.inside = false
    setInside(false)
    if (box.current!.open) box.current!.close()
    box.current!.setAttribute('open', '')
  }
  const there = front && ready[front.slug]
  // at the end of a website the browser hands the wheel, the finger and the keys on to the box, as with any scrolling part of a page. Beside the website they belong to nothing
  useEffect(() => {
    if (!inside) return
    const el = box.current!
    const stop = (e: Event) => e.preventDefault()
    for (const kind of ['wheel', 'touchmove']) el.addEventListener(kind, stop, { passive: false })
    return () => { for (const kind of ['wheel', 'touchmove']) el.removeEventListener(kind, stop) }
  }, [inside])
  const past = () => { if (!box.current!.scrollTop) return; box.current!.scrollTop = 0; if (there) out(true) }
  // a phone has room for two of them only for a while
  const near = (i: number) => (roomy ? Math.abs(i - calm) < 2 : calm === seat && i === calm + 1)
  // in the order of the ride: a website that changes its place on the page loads again
  const loaded = sites.filter((s, i) => s.href && (i === seat || (near(i) && !(alone && i > seat))))
  const names = loaded.map((s) => s.slug).join()
  useEffect(() => setReady((was) => Object.fromEntries(Object.entries(was).filter(([slug]) => names.split(',').includes(slug)))), [names])
  return (
    <dialog ref={box} className="live" open data-inside={inside || undefined} aria-label={front ? `${front.name}, the real website` : 'The real website'} aria-hidden={!inside} inert={!inside} onCancel={(e) => { e.preventDefault(); out() }} onClose={() => { if (!box.current!.open) out() }} onClick={(e) => { if (e.target === box.current) out() }} onScroll={past}>
      {inside && front && (
        <div className="live-bar">
          <b>{front.name}</b>
          <a className="btn quiet" href={front.href} target="_blank" rel="noopener">New tab</a>
          <button type="button" className="btn" onClick={() => out()}>Back<span> to the ride</span></button>
        </div>
      )}
      <div ref={pane} className="live-pane" data-here={there || inside ? '' : undefined}>
        {loaded.map((s) => <iframe key={s.slug} src={s.href} title={`${s.name}, the real website`} data-slug={s.slug} data-front={s === front ? '' : undefined} sandbox={`allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox${s.href!.startsWith('/') ? '' : ' allow-same-origin'}`} allow="fullscreen" />)}
      </div>
    </dialog>
  )
}

/** Walks into the front screen. Without scripts, or with a key held down, it is a link like any other. */
export function StepIn({ slug, name, href }: { slug: string; name: string; href: string }) {
  const go = (e: MouseEvent) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ride.step() }
  return <a className="btn" href={href} target="_blank" rel="noopener" id={`live-${slug}`} aria-label={`Step inside: ${name}`} onClick={go}>Step inside</a>
}
