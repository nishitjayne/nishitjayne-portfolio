import type { Metadata, Viewport } from 'next'
import { Gabarito, Martian_Mono } from 'next/font/google'
import Link from 'next/link'
import { EMAIL, GITHUB, LINKEDIN } from '@/lib/projects'
import './globals.css'

const display = Gabarito({ subsets: ['latin'], variable: '--display' })
const mono = Martian_Mono({ subsets: ['latin'], variable: '--mono' })

export const metadata: Metadata = {
  title: { default: 'Nishit Jain, full-stack developer in Mumbai', template: '%s | Nishit Jain' },
  description: 'I build inventory apps, business tools and websites for small shops and teams. My printer will show you the work.',
  icons: '/logo.svg',
}
export const viewport: Viewport = { themeColor: '#d5e3ec' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`} data-scroll-behavior="smooth">
      <body>
        <header className="wrap top">
          <Link href="/" className="brand"><img src="/logo.svg" alt="" width={40} height={40} />Nishit Jain</Link>
          <nav aria-label="Main">
            <Link href="/#work">Work</Link>
            <Link href="/#order">Order</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="wrap foot">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <span>
            <a href={LINKEDIN}>LinkedIn</a>
            <a href={GITHUB}>GitHub</a>
          </span>
        </footer>
      </body>
    </html>
  )
}
