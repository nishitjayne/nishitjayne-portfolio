import Link from 'next/link'
import { LENGTH, REACH, RISE, centre } from '@/components/street/plan'
import { Plot } from '@/components/street/Plot'
import { Play, Seats } from '@/components/street/Seats'
import { stops } from '@/components/street/stops'
import { Facts } from '@/components/Facts'
import { Walk, Words } from '@/components/Walk'
import { EMAIL, GITHUB, LINKEDIN } from '@/lib/me'
import { facts } from '@/lib/seo'

export const metadata = { alternates: { canonical: '/' } }

const marks = [...stops.map((s, i) => ({ id: s.id, name: s.id === 'start' ? 'Free plot' : s.label, at: centre(i), from: centre(i) - 0.65, to: centre(i) + 0.65 })), { id: 'hire', at: LENGTH, from: RISE, to: LENGTH }]

export default function Home() {
  return (
    <Walk set="street" length={LENGTH} marks={marks} label="Along the street">
      <Facts of={facts.home} />
      <Words from={0} to={0.5}>
        <h1>I built every shop on this street.</h1>
        <p>Full stack developer in Mumbai. Three of these shops are live clients.</p>
        <div className="ways"><a className="btn" href="#mezvo">Take the walk</a><Link className="btn quiet" href="/projects">All projects</Link></div>
      </Words>
      {stops.map((s, i) => (
        <Words key={s.id} from={centre(i) - REACH} to={centre(i) + REACH}>
          <h2>{s.title}</h2>
          <p>{s.line}</p>
          {s.id === 'start' ? <Plot button={s.button} /> : <div className="ways"><Link className="btn" href={s.href} aria-label={`${s.button}: ${s.label}`}>{s.button}</Link>{s.id === 'house' && <Play />}</div>}
        </Words>
      ))}
      <Words from={RISE - 0.5} to={LENGTH + 1}>
        <h2>Even the city agrees.</h2>
        <p>Open to full-time roles and freelance projects.</p>
        <div className="ways four">
          <a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Hello Nishit')}`}>Email me</a>
          <Link className="btn quiet" href="/about#resume">Resume</Link>
          <a className="btn quiet" href={LINKEDIN} target="_blank" rel="noopener">LinkedIn</a>
          <a className="btn quiet" href={GITHUB} target="_blank" rel="noopener">GitHub</a>
        </div>
      </Words>
      <Seats />
    </Walk>
  )
}
