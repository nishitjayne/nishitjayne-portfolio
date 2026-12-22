'use client'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { stalls } from '@/lib/projects'
import { MALL, centre } from './street/plan'
import { recall, remember } from './street/walk'

/** Back to the street, at the spot the visitor left it. Someone who came straight to the market lands outside it. */
export function BackToStreet({ className, children = 'Back to the street' }: { className: string; children?: ReactNode }) {
  const path = usePathname()
  return (
    <Link className={className} href="/" aria-label="Back to the street" onClick={() => { if (path === '/mall' && !recall('/')) remember('/', centre(MALL)) }}>
      {children}
    </Link>
  )
}

/** The first button in the top bar: Start on the street, and everywhere else the way back to where you came in. */
export function TopBack() {
  const path = usePathname()
  if (path === '/') return <Link href="/#start" className="go">Start</Link>
  if (stalls.some((s) => path === `/work/${s.slug}`)) return <Link href="/mall" className="go" aria-label="Back to the market">&larr; Market</Link>
  return <BackToStreet className="go">&larr; Street</BackToStreet>
}
