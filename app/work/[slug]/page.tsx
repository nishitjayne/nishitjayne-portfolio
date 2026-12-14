import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Barcode } from '@/components/Barcode'
import { projects } from '@/lib/projects'

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = projects.find((x) => x.slug === slug)
  return { title: p?.name, description: p?.line }
}

export default async function Work({ params }: Props) {
  const { slug } = await params
  const i = projects.findIndex((x) => x.slug === slug)
  if (i < 0) notFound()
  const p = projects[i]
  const next = projects[(i + 1) % projects.length]
  return (
    <article className="wrap case">
      <p className="mono">{p.kind}</p>
      <h1>{p.name}</h1>
      <p className="lead">{p.line}</p>
      {p.image && <Image src={p.image} alt={p.alt!} width={1440} height={900} sizes="(max-width: 1240px) 94vw, 1200px" loading="eager" />}
      <div className="case-grid">
        <div>
          <h2>The problem</h2>
          <p>{p.problem}</p>
          <h2>What I built</h2>
          <ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul>
          <h2>The tricky part</h2>
          <p>{p.tricky}</p>
        </div>
        <aside className="slip">
          <p className="slip-title">Made with</p>
          <ul>{p.stack.split(', ').map((s) => <li key={s} className="on">{s}</li>)}</ul>
          {p.link && <a className="btn" href={p.link.href}>{p.link.label}</a>}
          <Barcode value={p.code} />
          <p>{p.code}</p>
        </aside>
      </div>
      <Link className="btn ghost" href={`/work/${next.slug}`}>Next: {next.name}</Link>
    </article>
  )
}
