import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { shopName } from '@/lib/shop'
import { Onward } from './Onward'

type Props = { params: Promise<{ name: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = shopName((await params).name)
  const [title, description] = [`${name}, opening here soon`, `One plot on Nishit Jain's street is still free, and the board on it already says ${name}.`]
  return name ? { title, description, robots: { index: false }, openGraph: { title, description, siteName: 'Nishit Jain', type: 'website' }, twitter: { card: 'summary_large_image', title, description } } : {}
}

/** A link for one person: the shutter carries their shop's name, and behind it stands the free plot with that name on its board. */
export default async function For({ params }: Props) {
  const name = shopName((await params).name)
  if (!name) notFound()
  const to = `/?shop=${encodeURIComponent(name)}#start`
  return (
    <div className="shut for">
      <h1>{name}</h1>
      <p>One plot on my street is still free. Your board is already up.</p>
      <div className="ways"><a className="btn" href={to}>See your shop</a></div>
      <Onward to={to} />
    </div>
  )
}
