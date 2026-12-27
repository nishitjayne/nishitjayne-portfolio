import type { Metadata } from 'next'
import Link from 'next/link'
import { from, LENGTH, until } from '@/components/websites/plan'
import { Facts } from '@/components/Facts'
import { Live } from '@/components/Live'
import { Walk, Words } from '@/components/Walk'
import { EMAIL } from '@/lib/me'
import { sites } from '@/lib/projects'
import { facts, page, share } from '@/lib/seo'

export const metadata: Metadata = page('/websites', 'Website Mall', 'Six websites on a merry-go-round. Each one comes round to face you and scrolls as you scroll.', share.websites)

const marks = sites.map((s, i) => ({ id: s.slug, name: s.name, at: from(i), from: from(i) - 0.3, to: until(i) + 0.3 }))

export default function Websites() {
  return (
    <Walk set="websites" length={LENGTH} marks={marks} label="The six websites">
      <Facts of={facts.list('/websites', 'Six websites', sites)} />
      <Words from={0} to={0.5}>
        <h1>Six websites on a merry-go-round.</h1>
        <p>Each one comes round to face you, and scrolls as you scroll.</p>
        <div className="ways"><a className="btn" href={`#${sites[0].slug}`}>Take a ride</a></div>
      </Words>
      {sites.map((s, i) => (
        <Words key={s.slug} from={from(i) - 0.2} to={until(i) + 0.12}>
          <h2>{s.name}</h2>
          <p>{s.line}</p>
          <div className="ways">
            {s.live && s.link ? <Live slug={s.slug} name={s.name} href={s.link.href} wall={s.wall} /> : s.link && <a className="btn" href={s.link.href} target="_blank" rel="noopener" aria-label={`${s.link.label}: ${s.name}`}>{s.link.label}</a>}
            <Link className={s.link ? 'btn quiet' : 'btn'} href={`/work/${s.slug}`} aria-label={`How it was made: ${s.name}`}>How it was made</Link>
          </div>
        </Words>
      ))}
      <Words from={LENGTH - 0.45} to={LENGTH + 1}>
        <h2>There is room for one more.</h2>
        <p>Tell me what your website should make people do, and I will tell you what I would build.</p>
        <div className="ways">
          <a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent('A website for us')}`}>Email me</a>
          <Link className="btn quiet" href="/#websites">Back to the street</Link>
        </div>
      </Words>
    </Walk>
  )
}
