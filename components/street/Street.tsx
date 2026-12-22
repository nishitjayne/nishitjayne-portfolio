'use client'
import { useRef } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { EMAIL, GITHUB, LINKEDIN, projects } from '@/lib/projects'
import { FINALE, HOME, MALL, PLOT, REACH, ROOM, centre } from './plan'
import { Captions, Guard, useWaking, useWalk, type Caption } from './walk'
import { Pointer } from './Pointer'
import { Shutter } from './Shutter'

const load = () => import('./StreetScene')
if (typeof window !== 'undefined') load().catch(() => {}) // start fetching the scene while the words are being read
const StreetScene = dynamic(load, { ssr: false })

/** The words and a picture of the street come with the page. The living street fades in over the picture. */
export function Street() {
  const progress = useRef(0)
  const els = useRef<(HTMLElement | null)[]>([])
  const { still, state, tired, up, fail, ready } = useWaking(load)
  useWalk(progress, els, !!still, '/')
  const captions: Caption[] = [
    { from: 0, to: centre(0) - REACH, trim: '#a81f43', body: <><h1>I built every shop on this street.</h1><p>I&rsquo;m Nishit, a full-stack developer in Mumbai. Come for a walk.</p></> },
    ...projects.map((p, i) => ({
      from: centre(i) - REACH, to: centre(i) + REACH, trim: p.trim,
      body: <><h2>{p.name}</h2><p>{p.shop}</p><Link className="btn" href={`/work/${p.slug}`} aria-label={`Step inside ${p.name}`}>Step inside</Link></>,
    })),
    { from: centre(HOME) - REACH, to: centre(HOME) + REACH, trim: '#2f5a9e', body: <><h2>And this is my place.</h2><p>The desk everything on this street was built at. Come in and I will tell you who I am.</p><div className="ways"><Link className="btn" href="/about">About me</Link><Link className="btn ghost" href="/about#resume">Resume</Link></div></> },
    { from: centre(MALL) - REACH, to: centre(MALL) + REACH, trim: '#16615a', body: <><h2>The stall market.</h2><p>Smaller things I built, six stalls under one roof. Step in and I will walk you round them.</p><Link className="btn" href="/mall">Walk the market</Link></> },
    { from: PLOT - REACH, to: PLOT + REACH, trim: '#a81f43', body: <><h2>This plot is free.</h2><p>Tell me what eats your time every week. I will build the thing that fixes it.</p><a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Claiming the plot')}`}>Claim the plot</a></> },
    { from: FINALE + 0.01, to: 1, trim: '#a81f43', body: <><h2>Even the city agrees.</h2><div className="ways"><a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Hello Nishit')}`}>Email me</a><a className="btn ghost" href={LINKEDIN}>LinkedIn</a><a className="btn ghost" href={GITHUB}>GitHub</a></div></> },
  ]
  return (
    <div className={`street ${state}${tired ? ' tired' : ''}`}>
      {/* places to jump to: the top of the street, and the house, where its caption is fully shown */}
      <span id="start" className="stop" />
      <span id="home" className="stop" style={{ top: `${centre(HOME) * ROOM}vh` }} />
      <div className="sky" aria-hidden>
        <div className="night" />
        {still !== null && state !== 'picture' && (
          <Guard onFail={fail}><StreetScene progress={progress} still={still} onReady={ready} /></Guard>
        )}
        <picture className="poster">
          <source media="(max-width: 640px), (max-aspect-ratio: 21/20)" srcSet="/street-tall.webp" />
          <img src="/street-wide.webp" alt="" fetchPriority="high" />
        </picture>
      </div>
      <Captions list={captions} els={els} />
      <Pointer />
      <Shutter up={up} slow={state === 'slow'} sign="Nishit’s Street" what="the shops" />
    </div>
  )
}
