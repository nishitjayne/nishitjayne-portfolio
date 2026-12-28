import Image from 'next/image'
import Link from 'next/link'
import { EMAIL, GITHUB, LINKEDIN } from '@/lib/me'

/** The last scene of every page inside: out on the street again, in front of the plot that is still free. */
export function Foot() {
  return (
    <footer className="foot">
      <Image className="plot-wide" src="/plot-wide.webp" alt="" width={1920} height={760} sizes="100vw" />
      <Image className="plot-tall" src="/plot-tall.webp" alt="" width={900} height={760} sizes="100vw" />
      <div className="foot-say">
        <h2>One plot on this street is still free.</h2>
        <p>Three lines are enough to start: what eats your time, who does it today, and when it has to stop.</p>
        <div className="ways">
          <a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Claiming the plot')}`}>Email me</a>
          <Link className="btn quiet" href="/#start">Put your name on it</Link>
        </div>
      </div>
      <address>
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        <a href={LINKEDIN} target="_blank" rel="noopener">LinkedIn</a>
        <a href={GITHUB} target="_blank" rel="noopener">GitHub</a>
        <Link href="/about#resume">Resume</Link>
        <span>Mumbai, India (UTC+5:30)</span>
      </address>
    </footer>
  )
}
