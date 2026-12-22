import type { Metadata, Viewport } from 'next'
import { Gabarito } from 'next/font/google'
import Link from 'next/link'
import { QuickMenu } from '@/components/QuickMenu'
import { TopBack } from '@/components/Back'
import { MailDesk } from '@/components/MailDesk'
import { EMAIL, GITHUB, LINKEDIN } from '@/lib/projects'
import './globals.css'

const display = Gabarito({ subsets: ['latin'], variable: '--display' })

export const metadata: Metadata = {
  metadataBase: new URL('https://nishitjayne-portfolio.vercel.app'),
  title: { default: 'Nishit Jain, full-stack developer in Mumbai', template: '%s | Nishit Jain' },
  description: 'I build inventory apps, business tools and websites for small shops and teams. Take a walk down my street and see them.',
  icons: '/logo.svg',
}
export const viewport: Viewport = { themeColor: '#4b4585' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable} data-scroll-behavior="smooth">
      <body>
        <header className="wrap top">
          <Link href="/#home" className="brand" aria-label="Nishit Jain: go to my house on the street"><img src="/logo.svg" alt="" width={40} height={40} />Nishit Jain</Link>
          <div className="pill">
            <TopBack />
            <QuickMenu />
          </div>
        </header>
        <main>{children}</main>
        <footer className="wrap foot">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <span>
            <a href={LINKEDIN}>LinkedIn</a>
            <a href={GITHUB}>GitHub</a>
          </span>
        </footer>
        <MailDesk />
      </body>
    </html>
  )
}
