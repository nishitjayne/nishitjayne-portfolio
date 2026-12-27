import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Closed' }

/** A shutter that stays down: nothing lives at this address. */
export default function Closed() {
  return (
    <div className="shut">
      <h1>Closed.</h1>
      <p>Nothing lives at this address. It may have moved when I rebuilt the street.</p>
      <div className="ways"><Link className="btn" href="/">To the street</Link><Link className="btn quiet" href="/projects">All projects</Link></div>
    </div>
  )
}
