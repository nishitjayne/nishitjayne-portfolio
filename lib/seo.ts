/** What search engines and shared links are told about every page. */
import type { Metadata } from 'next'
import { EMAIL, GITHUB, HOME, LINKEDIN } from './me.ts'
import { clients, sites, type Project } from './projects.ts'

type Picture = { url: string; width: number; height: number; alt: string }
const card = (name: string, alt: string): Picture => ({ url: `/share/${name}.jpg`, width: 1200, height: 630, alt })
export const share = {
  street: card('street', 'A street of small lit shops in Mumbai at night'),
  websites: card('websites', 'A merry-go-round with a website on every screen'),
  mall: card('mall', 'Six stalls in an old market hall at night'),
  house: card('house', 'A small house at night with a gaming room upstairs, and a Supra, a Skyline and a Trident outside'),
}
/** A project shares its first picture; the picture service hands out a size and a format that every app can show. */
export const shot = (p: Project): Picture => ({ url: `/_next/image?url=${encodeURIComponent(`/work/${p.slug}-1.webp`)}&w=1200&q=75`, width: 1200, height: 750, alt: p.shots[0] })

export function page(path: string, title: string, description: string, picture: Picture = share.street): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: 'Nishit Jain', locale: 'en_IN', type: 'website', images: [picture] },
    twitter: { card: 'summary_large_image', title, description, images: [picture] },
  }
}

const me = {
  '@type': 'Person',
  '@id': `${HOME}/#me`,
  name: 'Nishit Jain',
  url: HOME,
  email: EMAIL,
  jobTitle: 'Full stack developer',
  address: { '@type': 'PostalAddress', addressLocality: 'Mumbai', addressCountry: 'IN' },
  sameAs: [LINKEDIN, GITHUB],
  knowsAbout: ['Web development', 'React', 'Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Three.js', 'SAP integration', 'Python'],
}
const at = (p: Project) => `${HOME}/work/${p.slug}`

export const facts = {
  home: [me, { '@type': 'WebSite', '@id': `${HOME}/#site`, url: HOME, name: 'Nishit Jain', description: 'The portfolio of Nishit Jain, full stack developer in Mumbai.', publisher: { '@id': me['@id'] } }],
  about: [{ '@type': 'ProfilePage', url: `${HOME}/about`, mainEntity: me }],
  list: (path: string, name: string, items: Project[]) => [
    { '@type': 'CollectionPage', url: HOME + path, name, mainEntity: { '@type': 'ItemList', itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: at(p) })) } },
  ],
  project: (p: Project) => [
    {
      '@type': sites.includes(p) ? 'WebSite' : clients.includes(p) ? 'SoftwareApplication' : 'CreativeWork',
      '@id': at(p),
      name: p.name,
      description: p.line,
      url: p.link ? new URL(p.link.href, HOME).href : at(p),
      mainEntityOfPage: at(p),
      image: `${HOME}/work/${p.slug}-1.webp`,
      keywords: p.stack,
      creator: me,
      ...(clients.includes(p) && !sites.includes(p) && { applicationCategory: 'BusinessApplication' }),
    },
    { '@type': 'BreadcrumbList', itemListElement: [['All projects', `${HOME}/projects`], [p.name, at(p)]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ],
}
