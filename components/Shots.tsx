'use client'
import { useRef, useState, ViewTransition } from 'react'
import Image from 'next/image'

/** The pictures of a project: swipe the big one, or press a small one below it. The browser does the sliding. */
export function Shots({ slug, shots }: { slug: string; shots: string[] }) {
  const track = useRef<HTMLUListElement>(null)
  const [at, setAt] = useState(0)
  const go = (i: number) => track.current!.scrollTo({ left: i * track.current!.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  return (
    <section className="shots" aria-label="Pictures">
      <ViewTransition name={`shot-${slug}`} share="grow" default="none">
        <ul ref={track} tabIndex={0} aria-label="The pictures, one beside the other" onScroll={({ currentTarget: t }) => setAt(Math.round(t.scrollLeft / t.clientWidth))}>
          {shots.map((alt, i) => (
            <li key={alt}><Image src={`/work/${slug}-${i + 1}.webp`} alt={alt} width={1920} height={1200} sizes="(max-width: 900px) 100vw, 58vw" loading={i ? 'lazy' : 'eager'} fetchPriority={i ? 'auto' : 'high'} /></li>
          ))}
        </ul>
      </ViewTransition>
      <div className="thumbs">
        {shots.map((alt, i) => (
          <button key={alt} type="button" aria-label={`Picture ${i + 1}: ${alt}`} aria-current={i === at} onClick={() => go(i)}><Image src={`/work/${slug}-${i + 1}.webp`} alt="" width={160} height={100} sizes="104px" /></button>
        ))}
      </div>
    </section>
  )
}
