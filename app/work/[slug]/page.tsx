import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Facts } from '@/components/Facts'
import { Foot } from '@/components/Foot'
import { Shots } from '@/components/Shots'
import { everything, sites, stalls } from '@/lib/projects'
import { facts, page, shot } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => everything.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = everything.find((x) => x.slug === slug)
  return p ? page(`/work/${slug}`, `${p.name}, ${p.kind.toLowerCase()}`, `${p.line} Made with ${p.stack}.`, shot(p)) : {}
}

export default async function Work({ params }: Props) {
  const { slug } = await params
  const i = everything.findIndex((x) => x.slug === slug)
  if (i < 0) notFound()
  const p = everything[i]
  const next = everything[(i + 1) % everything.length]
  // the street is one press away in the bar, on every page
  const back = stalls.includes(p) ? ['/mall', 'Back to the stalls'] : sites.includes(p) && ['/websites', 'Back to the websites']
  return (
    <>
      <article className="shop" style={{ '--wall': p.wall } as CSSProperties}>
        <Facts of={facts.project(p)} />
        <header>
          <div className="shop-say">
            <h1>{p.name}</h1>
            <p className="kind">{p.kind}</p>
            <p className="lead">{p.line}</p>
            {(p.link || back) && (
              <div className="ways">
                {p.link && <a className="btn" href={p.link.href} target="_blank" rel="noopener">{p.link.label}</a>}
                {back && <Link className="btn quiet" href={`${back[0]}#${p.slug}`}>{back[1]}</Link>}
              </div>
            )}
          </div>
          <Shots slug={p.slug} shots={p.shots} />
        </header>
        <div className="story">
          {(p.said || p.result) && (
            <section className="proof">
              {p.said && <figure><blockquote>&ldquo;{p.said.words}&rdquo;</blockquote><figcaption>{p.said.who}, {p.said.role}</figcaption></figure>}
              {p.result && <p>{p.result}</p>}
            </section>
          )}
          <section className="problem"><h2>The problem</h2><p>{p.problem}</p></section>
          <section className="built"><h2>What I built</h2><ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul></section>
          <section className="tricky"><h2>The tricky part</h2><p>{p.tricky}</p></section>
          <section className="stack"><h2>Made with</h2><ul>{p.stack.split(', ').map((s) => <li key={s}>{s}</li>)}</ul></section>
        </div>
      </article>
      <Link className="next" href={`/work/${next.slug}`} style={{ '--wall': next.wall } as CSSProperties}>
        <span><small>Next door</small><strong>{next.name}</strong><span>{next.line}</span></span>
        <Image src={`/work/${next.slug}-1.webp`} alt="" width={1920} height={1200} sizes="(max-width: 700px) 80vw, 40vw" />
      </Link>
      <Foot />
    </>
  )
}
