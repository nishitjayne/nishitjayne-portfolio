'use client'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ride } from './websites/now'

type Site = { slug: string; name: string; href?: string }

/**
 * The real websites on the merry-go-round. The one in front runs inside its screen and scrolls along with the ride: each
 * site listens for that (a line in its index.html) and answers when it is ready. Until then a still picture of it is seen.
 * The next one loads while the visitor is still busy with this one, so it is there when it comes round. Stepping in hands
 * the website to the visitor, to scroll and to press. Our own page (Golden Doors) is shut off from this address, so the
 * browser gives it a thread of its own like the others; sharing one made the ride stutter.
 */
export function Live({ sites }: { sites: Site[] }) {
  const box = useRef<HTMLDialogElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const [seat, setSeat] = useState(-2) // -1: the ride is on show, and the first website may load
  const [half, setHalf] = useState(-1)
  const [inside, setInside] = useState(false)
  const [ready, setReady] = useState<Record<string, true>>({})
  const front = sites[seat]

  useEffect(() => {
    ride.pane = pane.current
    ride.turn = (to) => { setSeat(to); setReady((was) => { const keep = [to, to + 1].map((i) => sites[i]?.slug); return Object.fromEntries(Object.entries(was).filter(([slug]) => keep.includes(slug))) }) }
    ride.half = setHalf
    ride.step = () => {
      const el = box.current!
      const last = sites.findLastIndex((s) => document.getElementById(s.slug)!.offsetTop <= scrollY + innerHeight * 0.6)
      if (ride.seat < 0) setSeat(Math.max(0, last)) // no 3D here: whichever the words are about
      if (el.open) el.close()
      el.showModal()
      ride.inside = true
      setInside(true)
    }
    const heard = (e: MessageEvent) => {
      const from = [...pane.current!.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source)
      if (e.data !== 'ride' || !from) return
      from.contentWindow!.postMessage({ ride: 'front' in from.dataset ? ride.at : 0 }, '*')
      setTimeout(() => setReady((was) => ({ ...was, [from.dataset.slug!]: true })), 350) // it has drawn itself at the right height by then
    }
    addEventListener('message', heard)
    return () => { removeEventListener('message', heard); Object.assign(ride, { pane: null, seat: -1, inside: false, turn: () => {}, half: () => {}, step: () => {} }) }
  }, [sites])

  /** Out again. The box stays, so the website does not have to load a second time. */
  const out = () => {
    if (!ride.inside) return
    ride.inside = false
    setInside(false)
    if (box.current!.open) box.current!.close()
    box.current!.setAttribute('open', '')
  }
  const roomy = typeof window !== 'undefined' && innerWidth > 900 && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  const there = front && ready[front.slug]
  // a phone has room for two of them only for a while
  const ahead = roomy ? seat === -1 || there : half === seat
  const loaded = [seat, ...(ahead && !inside ? [seat + 1] : [])].map((i) => sites[i]).filter((s) => s?.href)
  return (
    <dialog ref={box} className="live" open data-inside={inside || undefined} aria-label={front ? `${front.name}, the real website` : 'The real website'} aria-hidden={!inside} inert={!inside} onCancel={(e) => { e.preventDefault(); out() }} onClose={() => { if (!box.current!.open) out() }} onClick={(e) => { if (e.target === box.current) out() }}>
      {inside && front && (
        <div className="live-bar">
          <b>{front.name}</b>
          <a className="btn quiet" href={front.href} target="_blank" rel="noopener">New tab</a>
          <button type="button" className="btn" onClick={out}>Back to the ride</button>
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
