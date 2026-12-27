import { ViewTransition, type CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Facts } from '@/components/Facts'
import { Foot } from '@/components/Foot'
import { clients, everything, sites, stalls, type Project } from '@/lib/projects'
import { facts, page } from '@/lib/seo'

const about = 'Every project of Nishit Jain on one page: three live client projects, five more websites and six smaller things made to learn something.'
export const metadata: Metadata = page('/projects', 'All projects', about)

const Front = ({ p, sizes, first }: { p: Project; sizes: string; first?: boolean }) => (
  <Link href={`/work/${p.slug}`} className="tile" data-mid={p.mid} style={{ '--wall': p.wall } as CSSProperties}>
    <span><strong>{p.name}</strong><span>{p.line}</span></span>
    <ViewTransition name={`shot-${p.slug}`} share="grow" default="none"><Image src={`/work/${p.slug}-1.webp`} alt="" width={1920} height={1200} sizes={sizes} loading={first ? 'eager' : 'lazy'} /></ViewTransition>
  </Link>
)

export default function Projects() {
  return (
    <>
      <div className="list">
        <Facts of={facts.list('/projects', 'All projects', everything)} />
        <h1>Everything on one page.</h1>
        <h2>In use by clients</h2>
        <div className="tiles trio">{clients.map((p, i) => <Front key={p.slug} p={p} first sizes={i ? '(max-width: 900px) 60vw, 26vw' : '(max-width: 900px) 92vw, 56vw'} />)}</div>
        <h2>More websites</h2>
        <div className="tiles five">{sites.filter((p) => !clients.includes(p)).map((p) => <Front key={p.slug} p={p} sizes="(max-width: 900px) 92vw, 40vw" />)}</div>
        <h2>Made to learn something</h2>
        <div className="rows">
          {stalls.map((p) => (
            <Link key={p.slug} href={`/work/${p.slug}`}>
              <ViewTransition name={`shot-${p.slug}`} share="grow" default="none"><Image src={`/work/${p.slug}-1.webp`} alt="" width={1920} height={1200} sizes="180px" /></ViewTransition>
              <span><strong>{p.name}</strong><span>{p.line}</span></span>
            </Link>
          ))}
        </div>
      </div>
      <Foot />
    </>
  )
}
