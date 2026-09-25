import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { getStripe } from '@/lib/donations/stripe'
import { getPayloadClient } from '@/lib/site'

export const metadata: Metadata = { title: 'Thank you for your donation', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function DonationThanks({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams
  const stripe = getStripe()
  const payload = await getPayloadClient()
  const settings: any = await payload.findGlobal({ slug: 'donation-settings', depth: 0 }).catch(() => null)

  let amount: string | null = null
  let monthly = false
  let name: string | null = null
  if (stripe && session_id && /^cs_[A-Za-z0-9_]+$/.test(session_id)) {
    try {
      const s = await stripe.checkout.sessions.retrieve(session_id)
      if (s.metadata?.kind === 'donation' && s.status === 'complete') {
        amount = `£${((s.amount_total ?? 0) / 100).toFixed(2).replace(/\.00$/, '')}`
        monthly = s.mode === 'subscription'
        name = s.customer_details?.name?.split(' ')[0] ?? null
      }
    } catch {
      // Show the general thank-you if the session can't be read.
    }
  }

  return (
    <>
      <DetailHero
        tagline="you’re a star"
        title={name ? `Thank you, ${name}!` : 'Thank you!'}
        intro={
          amount
            ? `Your ${monthly ? `monthly donation of ${amount}` : `donation of ${amount}`} helps keep arts and music thriving in Bognor Regis.`
            : 'Your donation helps keep arts and music thriving in Bognor Regis.'
        }
        image="/brand/explore/membership.jpg"
      />
      <ol className="steps steps--next">
        <li><span className="steps__n" aria-hidden="true">1</span><h3>Receipt on its way</h3><p>Stripe emails your receipt to the address you gave. Check your spam folder if you can’t see it.</p></li>
        <li>
          <span className="steps__n" aria-hidden="true">2</span>
          {monthly ? (
            <><h3>Monthly giving</h3><p>We’ll take the same amount each month.{settings?.manageUrl ? <> You can <a href={settings.manageUrl}>change or cancel it here</a> at any time.</> : ' Contact us to change or cancel it at any time.'}</p></>
          ) : (
            <><h3>Where it goes</h3><p>Every pound goes towards events, workshops and bringing Bognor’s creative community together.</p></>
          )}
        </li>
        <li><span className="steps__n" aria-hidden="true">3</span><h3>Spread the word</h3><p>Tell a friend about BAM, or come along to something on What’s On.</p></li>
      </ol>
      <aside className="cta-band">
        <div><h2>See what your support makes possible</h2><p>Gigs, exhibitions, heritage walks and community events across Bognor.</p></div>
        <div className="cta-row"><Link className="button" href="/whats-on">What’s On</Link><Link className="button button--ghost" href="/">Home</Link></div>
      </aside>
    </>
  )
}
