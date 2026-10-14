import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/nunito'
import '@fontsource/caveat-brush'
import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import React from 'react'
import { HeaderNav } from '@/components/NavLinks'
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
  const signedIn = (await cookies()).has('payload-token')
  const siteName = settings?.siteName || 'Bognor Arts & Music'

  return (
    <html lang="en-GB">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        <header className="site-header">
          <div className="wrap site-header__inner">
            <Link href="/" className="brand" aria-label={`${siteName}: home`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/bam-logo-128.png" alt="" width={64} height={64} />
            </Link>
            <HeaderNav links={links} signedIn={signedIn} />
          </div>
        </header>

        <main id="main" className="wrap">{children}</main>

        <footer className="site-footer">
          <WaveDivider className="site-footer__wave" fill="var(--ink)" />
          <div className="wrap">
            <div className="site-footer__cta">
              <div>
                <p className="script site-footer__script" aria-hidden="true">be part of it</p>
                <h2>Join Bognor’s creative community</h2>
                <p>Membership is free to start. List your events, meet other creatives and get the BAM newsletter.</p>
              </div>
              <div className="cta-row">
                <Link className="button" href="/membership">Become a member</Link>
                <Link className="button button--ghost" href="/members">Member login</Link>
              </div>
            </div>

            <div className="site-footer__grid">
              <div className="site-footer__brand">
                <Link href="/" aria-label={`${siteName}: home`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/bam-art-white.png" alt="" width={120} height={120} />
                </Link>
                <p>{settings?.tagline || 'Bringing together the artists, musicians, venues and community groups of Bognor Regis.'}</p>
                {settings?.socials?.length ? (
                  <ul className="site-footer__socials" aria-label="Follow BAM">
                    {settings.socials.map((s) => <li key={s.url}><a href={s.url} rel="noopener">{s.platform}</a></li>)}
                  </ul>
                ) : null}
              </div>
              <nav aria-labelledby="f-explore">
                <h2 id="f-explore">Explore</h2>
                <ul>
                  {(nav?.footerLinks?.length ? nav.footerLinks : [
                    { label: 'What’s On', href: '/whats-on' },
                    { label: 'Venues', href: '/venues' },
                    { label: 'Organisations', href: '/organisations' },
                    { label: 'News', href: '/news' },
                    { label: 'About BAM', href: '/about' },
                  ]).map((l: any) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
                </ul>
              </nav>
              <nav aria-labelledby="f-involved">
                <h2 id="f-involved">Get involved</h2>
                <ul>
                  <li><Link href="/membership">Membership</Link></li>
                  <li><Link href="/membership/apply">Apply to join</Link></li>
                  <li><Link href="/members/events/new">Submit an event</Link></li>
                  <li><Link href="/members">Member area</Link></li>
                  <li><Link href="/donate">Donate</Link></li>
                </ul>
              </nav>
              <div>
                <h2>Contact</h2>
                <ul className="site-footer__contact">
                  {settings?.contact?.email && <li><a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></li>}
                  {settings?.contact?.phone && <li><a href={`tel:${settings.contact.phone.replace(/\s/g, '')}`}>{settings.contact.phone}</a></li>}
                  {settings?.contact?.address && <li className="site-footer__address">{settings.contact.address}</li>}
                  <li><Link href="/contact">Send us a message</Link></li>
                </ul>
              </div>
            </div>

            <div className="site-footer__legal">
              <p>© {new Date().getFullYear()} {siteName}</p>
              <ul>
                <li><Link href="/privacy">Privacy</Link></li>
                <li><Link href="/cookies">Cookies</Link></li>
                <li><Link href="/accessibility">Accessibility</Link></li>
                <li><Link href="/submission-guidelines">Submission guidelines</Link></li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
