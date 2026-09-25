import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { getPayloadClient } from '@/lib/site'

export const metadata: Metadata = { title: 'Application sent', robots: { index: false } }

export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier: slug } = await searchParams
  const payload = await getPayloadClient()
  const tier = slug ? (await payload.find({ collection: 'membership-tiers', where: { slug: { equals: slug } }, limit: 1, depth: 0 })).docs[0] : null
  return (
    <>
      <DetailHero tagline="thank you!" title="Application sent" intro="We’ve emailed you a copy. Here’s what happens next." image="/brand/explore/membership.jpg" />
      <ol className="steps steps--next">
        <li><span className="steps__n" aria-hidden="true">1</span><h3>We take a look</h3><p>A BAM volunteer reviews your application, usually within a week. We may email you with a question.</p></li>
        <li><span className="steps__n" aria-hidden="true">2</span><h3>You get an email</h3><p>Once approved, we’ll email you a link to set your password and sign in.</p></li>
        <li>
          <span className="steps__n" aria-hidden="true">3</span>
          {tier?.isPaid ? (
            <><h3>Pay securely</h3><p>As you chose {tier.name} (£{tier.annualPrice} a year), the email includes a secure payment link. Nothing is charged until then.</p></>
          ) : (
            <><h3>Start listing events</h3><p>Sign in to the member area to add your events to What’s On.</p></>
          )}
        </li>
      </ol>
      <aside className="cta-band">
        <div><h2>While you wait</h2><p>See what’s happening around Bognor this week.</p></div>
        <div className="cta-row"><Link className="button" href="/whats-on">What’s On</Link><Link className="button button--ghost" href="/">Home</Link></div>
      </aside>
    </>
  )
}
