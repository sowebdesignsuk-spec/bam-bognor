import '@fontsource-variable/bitter'
import '@fontsource-variable/source-sans-3'
import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import React from 'react'
import { NavLinks } from '@/components/NavLinks'
import { WaveDivider } from '@/components/Wave'
import { getPayloadClient } from '@/lib/site'
import './styles.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'Bognor Arts & Music (BAM)', template: '%s | Bognor Arts & Music' },
  description: 'Discover arts, music, heritage and community activity in Bognor Regis.',
  openGraph: { siteName: 'Bognor Arts & Music', images: [{ url: '/brand/og-default.jpg', width: 1200, height: 630 }], locale: 'en_GB', type: 'website' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fbfc' },
    { media: '(prefers-color-scheme: dark)', color: '#08171f' },
  ],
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
            <Link href="/" className="brand" aria-label={`${siteName}: home`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/bam-logo-128.png" alt="" width={56} height={56} />
              <span className="brand__name" aria-hidden="true">
                bognor arts and music
                <small>Arts · Music · Heritage · Community</small>
              </span>
            </Link>
            <nav aria-label="Main" style={{ flex: '1 1 auto' }}>
              <NavLinks links={links} />
            </nav>
            <form action="/search" role="search" className="header-search">
              <label htmlFor="site-q" className="visually-hidden">Search the site</label>
              <input id="site-q" name="q" type="search" placeholder="Search BAM" />
            </form>
          </div>
        </header>

        <main id="main" className="wrap">{children}</main>

        <footer className="site-footer">
          <WaveDivider className="site-footer__wave" fill="var(--ink)" />
          <div className="wrap site-footer__inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/bam-art-white.png" alt="Bognor Arts and Music logo" width={140} height={140} />
            <div>
              <h2>{siteName.toLowerCase()}</h2>
              <p>Bringing together the artists, musicians, venues and community groups of Bognor Regis.</p>
              {settings?.contact?.email && <p><a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></p>}
              {settings?.contact?.phone && <p>{settings.contact.phone}</p>}
            </div>
            <div>
              <h2>explore</h2>
              <ul>
                {links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
                <li><Link href="/members">Member login</Link></li>
              </ul>
              {settings?.socials?.length ? (
                <>
                  <h2 style={{ marginTop: 18 }}>follow us</h2>
                  <ul>{settings.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}</ul>
                </>
              ) : null}
            </div>
          </div>
          <div className="wrap site-footer__legal">
            <ul>
              <li>© {new Date().getFullYear()} {siteName}</li>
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
