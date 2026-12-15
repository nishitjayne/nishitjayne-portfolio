'use client'
import { useRef, useState } from 'react'
import Image from 'next/image'

/** Swipe, scroll, arrow keys or buttons: the browser does the sliding. */
export function Shots({ slug, name, shots }: { slug: string; name: string; shots: string[] }) {
  const track = useRef<HTMLUListElement>(null)
  const [at, setAt] = useState(0)
  const aim = useRef(0) // where it is heading, so quick presses each count
  const go = (i: number) => {
    const t = track.current!
    aim.current = (i + shots.length) % shots.length
    t.scrollTo({ left: aim.current * t.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return (
    <section className="shots" aria-label={`${name} pictures`}>
      <ul ref={track} tabIndex={0} aria-label="Slides" onScroll={({ currentTarget: t }) => setAt(Math.round(t.scrollLeft / t.clientWidth))} onScrollEnd={({ currentTarget: t }) => { aim.current = Math.round(t.scrollLeft / t.clientWidth) }}>
        {shots.map((alt, i) => (
          <li key={alt}><Image src={`/work/${slug}-${i + 1}.jpg`} alt={alt} width={1920} height={1200} sizes="(max-width: 1240px) 94vw, 1200px" loading={i ? 'lazy' : 'eager'} fetchPriority={i ? 'auto' : 'high'} /></li>
        ))}
      </ul>
      <div className="turn">
        <button className="btn ghost" onClick={() => go(aim.current - 1)}>Previous</button>
        <span className="dots">{shots.map((alt, i) => <button key={alt} aria-label={`Picture ${i + 1}`} aria-current={i === at} onClick={() => go(i)} />)}</span>
        <button className="btn ghost" onClick={() => go(aim.current + 1)}>Next</button>
      </div>
    </section>
  )
}
