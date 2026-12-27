import type { Metadata, Viewport } from 'next'
import { Anek_Latin } from 'next/font/google'
import { Bar } from '@/components/Bar'
import { MailDesk } from '@/components/MailDesk'
import { Theatre } from '@/components/Theatre'
import { HOME } from '@/lib/me'
import { clients, everything, sites } from '@/lib/projects'
import { page } from '@/lib/seo'
import './globals.css'

// drawn in Mumbai, by Ek Type
const display = Anek_Latin({ subsets: ['latin'], variable: '--display' })

const home = page('/', 'Nishit Jain, full stack developer in Mumbai', 'I build inventory apps, business portals and websites for small shops and big warehouses. Walk down my street in 3D and step into every project.')
export const metadata: Metadata = { ...home, metadataBase: new URL(HOME), title: { default: home.title as string, template: '%s | Nishit Jain' }, alternates: undefined, icons: '/logo.svg' }
export const viewport: Viewport = { themeColor: '#0b1226' }

/** Which door on the street each page lies behind, so the way back ends in front of it. */
const doors = { '/about': 'house', '/websites': 'websites', '/mall': 'market', ...Object.fromEntries(everything.map((p) => [`/work/${p.slug}`, clients.includes(p) ? p.slug : sites.includes(p) ? 'websites' : 'market'])) }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable} data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        <Theatre />
        <Bar doors={doors} />
        <main id="main">{children}</main>
        <MailDesk />
        {/* without scripts there is no set and no scrolling story, so every word is simply on the page */}
        <noscript><style>{'.shutter,.quick,.hear,.line,.walk::before,.words::before,.plot input,.plot label{display:none!important}.walk{height:auto!important;padding:120px var(--side) 60px;display:grid;gap:64px}.walk .words{position:static;visibility:visible}.walk .words>*{opacity:1;translate:none}'}</style></noscript>
      </body>
    </html>
  )
}
