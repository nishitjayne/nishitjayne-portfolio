import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shots } from '@/components/Shots'
import { everything, stalls } from '@/lib/projects'

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => everything.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = everything.find((x) => x.slug === slug)
  return { title: p?.name, description: p?.line }
}

export default async function Work({ params }: Props) {
  const { slug } = await params
  const i = everything.findIndex((x) => x.slug === slug)
  if (i < 0) notFound()
  const p = everything[i]
  const next = everything[(i + 1) % everything.length]
  return (
    <article className="inside" style={{ '--wall': p.wall, '--trim': p.trim } as CSSProperties}>
      <header className="front">
        <div className="wrap">
          <p className="kind">{p.kind}</p>
          <h1>{p.name}</h1>
          <p className="lead">{p.line}</p>
        </div>
      </header>
      <div className="awning" aria-hidden />
      <div className="wrap counter">
        <Shots slug={p.slug} name={p.name} shots={p.shots} />
        <div className="story">
          <div>
            <h2>The problem</h2>
            <p>{p.problem}</p>
            <h2>What I built</h2>
            <ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul>
            <h2>The tricky part</h2>
            <p>{p.tricky}</p>
          </div>
          <aside>
            <h2>Made with</h2>
            <ul>{p.stack.split(', ').map((s) => <li key={s}>{s}</li>)}</ul>
            {p.link && <a className="btn" href={p.link.href}>{p.link.label}</a>}
          </aside>
        </div>
        <nav className="onward" aria-label="More projects">
          {stalls.includes(p) ? <Link className="btn ghost" href="/mall">Back to the market</Link> : <Link className="btn ghost" href="/">Back to the street</Link>}
          <Link className="btn ghost" href="/projects">All projects</Link>
          <Link className="btn" href={`/work/${next.slug}`}>Next door: {next.name}</Link>
        </nav>
      </div>
    </article>
  )
}
