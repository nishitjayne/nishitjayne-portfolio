import type { Metadata } from 'next'
import Link from 'next/link'
import { centre, LENGTH, REACH } from '@/components/market/plan'
import { Facts } from '@/components/Facts'
import { Walk, Words } from '@/components/Walk'
import { EMAIL } from '@/lib/me'
import { stalls } from '@/lib/projects'
import { facts, page, share } from '@/lib/seo'

export const metadata: Metadata = page('/mall', 'Stall Market', 'Six small projects in an old market hall: an ID card that keeps secrets, a webcam that takes the register, robots that ask first.', share.mall)

const marks = stalls.map((s, i) => ({ id: s.slug, name: s.name, at: centre(i), from: centre(i) - 0.57, to: centre(i) + 0.57 }))

export default function Market() {
  return (
    <Walk set="market" length={LENGTH} marks={marks} label="The six stalls">
      <Facts of={facts.list('/mall', 'Six stalls', stalls)} />
      <Words from={0} to={0.45}>
        <h1>Small ideas, six stalls.</h1>
        <p>Things I built to learn something. Press whatever looks like it does something.</p>
        <div className="ways"><a className="btn" href={`#${stalls[0].slug}`}>Look around</a></div>
      </Words>
      {stalls.map((s, i) => (
        <Words key={s.slug} from={centre(i) - REACH} to={centre(i) + REACH}>
          <h2>{s.name}</h2>
          <p>{s.line}</p>
          <div className="ways">
            <Link className="btn" href={`/work/${s.slug}`} aria-label={`How it was made: ${s.name}`}>How it was made</Link>
            {s.link && <a className="btn quiet" href={s.link.href} target="_blank" rel="noopener" aria-label={`${s.link.label}: ${s.name}`}>{s.link.label}</a>}
          </div>
        </Words>
      ))}
      <Words from={LENGTH - 0.45} to={LENGTH + 1}>
        <h2>Which one is close to yours?</h2>
        <p>If one of these is near something you need, tell me where it hurts.</p>
        <div className="ways">
          <a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Something like your stall')}`}>Email me</a>
          <Link className="btn quiet" href="/#market">Back to the street</Link>
        </div>
      </Words>
    </Walk>
  )
}
