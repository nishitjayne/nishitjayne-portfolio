'use client'
import { useRef } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { stalls } from '@/lib/projects'
import { Captions, Guard, useWaking, useWalk, type Caption } from '../street/walk'
import { Pointer } from '../street/Pointer'
import { Shutter } from '../street/Shutter'
import { REACH, stop } from './plan'
import { BackToStreet } from '../Back'

const load = () => import('./MallScene')
const MallScene = dynamic(load, { ssr: false })

/** The market: scroll and the camera turns from one stall to the next. The words work without the 3D. */
export function Market() {
  const progress = useRef(0)
  const els = useRef<(HTMLElement | null)[]>([])
  const { still, state, up, fail, ready } = useWaking(load)
  useWalk(progress, els, !!still, '/mall')
  const captions: Caption[] = [
    { from: 0, to: stop(0) - REACH, trim: '#16615a', body: <><h1>Six stalls under one roof.</h1><p>The smaller things I built, each for a real problem. Click any stall to look closer.</p></> },
    ...stalls.map((s, i) => ({
      from: stop(i) - REACH, to: stop(i) + REACH, trim: s.trim,
      body: <><h2>{s.name}</h2><p>{s.line}</p><Link className="btn" href={`/work/${s.slug}`} aria-label={`Step inside ${s.name}`}>Step inside</Link></>,
    })),
    { from: stop(5) + REACH + 0.02, to: 1, trim: '#16615a', body: <><h2>That is the whole market.</h2><div className="ways"><BackToStreet className="btn" /><Link className="btn ghost" href="/projects">All projects</Link></div></> },
  ]
  return (
    <div className={`street bazaar ${state}`}>
      <div className="sky" aria-hidden>
        {still !== null && state !== 'picture' && (
          <Guard onFail={fail}><MallScene progress={progress} still={still} onReady={ready} /></Guard>
        )}
      </div>
      <Captions list={captions} els={els} />
      <Pointer />
      <Shutter up={up} slow={state === 'slow'} sign="Stall Market" what="the market" />
    </div>
  )
}
