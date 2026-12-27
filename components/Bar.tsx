'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { EMAIL } from '@/lib/me'

const places = [
  ['/', 'The street', 'Start of the walk'],
  ['/work/mezvo', 'Mezvo Scan', 'Client app'],
  ['/work/spacegrow', 'SpaceGrow Media', 'Client website'],
  ['/work/dispatch-desk', 'Dispatch Desk', 'Client portal'],
  ['/websites', 'Website Mall', 'Six websites'],
  ['/mall', 'Stall Market', 'Six smaller projects'],
  ['/projects', 'All projects', 'The quick list'],
  ['/about', 'About me', ''],
  ['/how', 'How I drew this', 'Lines, paint, light'],
] as const

/** The street can be heard. The browser allows sound only after a press, so it starts silent every time. */
function useSound(here: boolean) {
  const ear = useRef<AudioContext>(undefined)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const fit = () => { ear.current?.[on && here && !document.hidden ? 'resume' : 'suspend']() }
    fit()
    document.addEventListener('visibilitychange', fit)
    return () => document.removeEventListener('visibilitychange', fit)
  }, [on, here])
  const press = () => {
    if (!ear.current) { const ctx = (ear.current = new AudioContext()); import('./street/sound').then(({ listen }) => listen(ctx)) }
    setOn(!on)
  }
  return { type: 'button', 'aria-pressed': on, onClick: press } as const
}

/** Who this is, the way back, and for people in a hurry everything else two taps away. */
export function Bar({ doors }: { doors: Record<string, string> }) {
  const menu = useRef<HTMLDetailsElement>(null)
  const path = usePathname()
  const sound = useSound(path === '/')
  const close = () => { if (menu.current) menu.current.open = false }
  useEffect(close, [path])
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node)) close() }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    addEventListener('pointerdown', outside)
    addEventListener('keydown', escape)
    return () => { removeEventListener('pointerdown', outside); removeEventListener('keydown', escape) }
  }, [])
  return (
    <header className="top" onClick={(e) => { const to = (e.target as Element).closest('a'); if (to?.pathname === location.pathname && !to.hash) scrollTo({ top: 0 }) }}>
      <Link href="/" className="brand" aria-label="Nishit Jain, to the start of the street"><img src="/logo.svg" alt="" width={36} height={36} />Nishit Jain</Link>
      {path !== '/' && <Link href={doors[path] ? `/#${doors[path]}` : '/'} className="back" aria-label="Back to the street"><span>Back to the street</span><span>Street</span></Link>}
      {path === '/' && <button className="hear" {...sound}><i aria-hidden />Sound</button>}
      <a className="btn small" href={`mailto:${EMAIL}`}>Email me</a>
      <details className="quick" ref={menu}>
        <summary>Menu</summary>
        <ul onClick={(e) => { if ((e.target as Element).closest('a')) close() }}>
          {places.map(([href, name, kind]) => <li key={href}><Link href={href} aria-current={path === href ? 'page' : undefined}>{name}{kind && <span>{kind}</span>}</Link></li>)}
          <li><Link href="/about#resume">Resume</Link></li>
          {path === '/' && <li className="only-phone"><button {...sound}>Sound of the street<i aria-hidden /></button></li>}
          <li className="only-phone"><a href={`mailto:${EMAIL}`}>Email me</a></li>
        </ul>
      </details>
    </header>
  )
}
