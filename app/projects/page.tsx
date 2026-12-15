import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { projects, stalls, type Project } from '@/lib/projects'

export const metadata: Metadata = { title: 'All projects', description: 'Six shops and six stalls: everything I have built that is worth showing.' }

function Front({ p }: { p: Project }) {
  return (
    <Link href={`/work/${p.slug}`} className="shopfront" style={{ '--wall': p.wall, '--trim': p.trim } as CSSProperties}>
      <span className="awning" aria-hidden />
      <span className="sill">
        <span className="kind">{p.kind}</span>
        <strong>{p.name}</strong>
        <span>{p.line}</span>
      </span>
      <Image src={`/work/${p.slug}-1.jpg`} alt={p.shots[0]} width={1920} height={1200} sizes="(max-width: 700px) 92vw, 560px" />
    </Link>
  )
}

export default function Projects() {
  return (
    <div className="wrap market">
      <h1>The whole market</h1>
      <h2>Six shops</h2>
      <div className="row two">{projects.map((p) => <Front key={p.slug} p={p} />)}</div>
      <h2>Six stalls</h2>
      <div className="row three">{stalls.map((p) => <Front key={p.slug} p={p} />)}</div>
    </div>
  )
}
