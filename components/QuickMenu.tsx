'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { EMAIL, projects } from '@/lib/projects'

/** For people in a hurry: everything, two taps away. */
export function QuickMenu() {
  const menu = useRef<HTMLDetailsElement>(null)
  const path = usePathname()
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
    <details className="quick" ref={menu}>
      <summary>Menu</summary>
      <ul>
        {projects.map((p) => <li key={p.slug}><Link href={`/work/${p.slug}`} aria-current={path === `/work/${p.slug}` ? 'page' : undefined}>{p.name}<span>{p.kind}</span></Link></li>)}
        <li><Link href="/mall" aria-current={path === '/mall' ? 'page' : undefined}>Stall market<span>Six smaller projects</span></Link></li>
        <li><Link href="/projects" aria-current={path === '/projects' ? 'page' : undefined}>All projects</Link></li>
        <li className="apart"><Link href="/about" aria-current={path === '/about' ? 'page' : undefined}>About me</Link></li>
        <li><Link href="/about#resume" onClick={close}>Resume</Link></li>
        <li><a href={`mailto:${EMAIL}`}>Email me</a></li>
      </ul>
    </details>
  )
}
