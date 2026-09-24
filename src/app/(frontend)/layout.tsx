import Link from 'next/link'
import React from 'react'
import { getPayloadClient } from '@/lib/site'
import './styles.css'

export const metadata = {
  title: { default: 'Bognor Arts & Music', template: '%s | Bognor Arts & Music' },
  description: 'Discover arts, music, heritage and community activity in Bognor Regis.',
}

const DEFAULT_NAV = [
  { label: "What's On", href: '/whats-on' },
  { label: 'Venues', href: '/venues' },
  { label: 'Organisations', href: '/organisations' },
  { label: 'Membership', href: '/membership' },
  { label: 'News', href: '/news' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
]

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getPayloadClient()
  const [nav, settings] = await Promise.all([
    payload.findGlobal({ slug: 'navigation', depth: 0 }).catch(() => null),
    payload.findGlobal({ slug: 'site-settings', depth: 0 }).catch(() => null),
  ])
  const links = nav?.headerLinks?.length ? nav.headerLinks : DEFAULT_NAV
  const siteName = settings?.siteName || 'Bognor Arts & Music'

  return (
    <html lang="en-GB">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        <header className="site-header">
          <div className="wrap site-header__inner">
            <Link href="/" className="brand">BAM <span className="brand__full">{siteName}</span></Link>
            <nav aria-label="Main">
              <ul className="nav">
                {links.map((l) => (
                  <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
                ))}
              </ul>
            </nav>
            <form action="/search" role="search" className="header-search">
              <label htmlFor="site-q" className="visually-hidden">Search the site</label>
              <input id="site-q" name="q" type="search" placeholder="Search" />
            </form>
          </div>
        </header>
        <main id="main" className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <p><strong>{siteName}</strong></p>
            {settings?.contact?.email && <p><a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></p>}
            {settings?.socials?.length ? (
              <ul className="inline-list">
                {settings.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}
              </ul>
            ) : null}
            <ul className="inline-list">
              <li><Link href="/privacy">Privacy</Link></li>
              <li><Link href="/cookies">Cookies</Link></li>
              <li><Link href="/accessibility">Accessibility</Link></li>
              <li><Link href="/submission-guidelines">Submission guidelines</Link></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  )
}
