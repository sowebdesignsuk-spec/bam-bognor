import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { getPayloadClient } from '@/lib/site'
import { turnstileSiteKey } from '@/lib/spam'
import { ApplyForm, type TierOption } from './ApplyForm'

export const metadata: Metadata = { title: 'Join BAM', description: 'Apply to become a member of Bognor Arts & Music.' }
export const dynamic = 'force-dynamic'

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ tier?: string }> }) {
  const { tier } = await searchParams
  const payload = await getPayloadClient()
  const tiers = await payload.find({ collection: 'membership-tiers', where: { and: [{ active: { equals: true } }, { public: { not_equals: false } }] }, sort: 'sortOrder', limit: 20, depth: 0 })
  const options: TierOption[] = tiers.docs.map((t) => ({
    slug: t.slug ?? String(t.id),
    name: t.name,
    price: t.isPaid ? `£${t.annualPrice ?? '?'} a year` : 'Free',
    description: t.description,
    concession: Boolean(t.requiresConcessionDeclaration),
    organisation: Boolean(t.forOrganisations),
    venue: Boolean(t.forVenues),
    highlight: t.highlightLabel,
  }))

  return (
    <>
      <DetailHero
        back={{ href: '/membership', label: 'Membership' }}
        tagline="join the BAM family"
        title="Apply to join BAM"
        intro="It takes about five minutes. A volunteer will review your application and email you, usually within a week."
        image="/brand/explore/membership.jpg"
      />
      <div className="form-page form-layout">
        <ApplyForm tiers={options} initialTier={tier} siteKey={turnstileSiteKey()} />
        <aside className="form-aside" aria-label="What happens next">
          <div className="form-aside__card">
            <h2>What happens next</h2>
            <ol className="form-aside__steps">
              <li><strong>We take a look.</strong> A BAM volunteer reviews your application, usually within a week.</li>
              <li><strong>You get an email.</strong> Once approved, we send you a link to set your password.</li>
              <li><strong>Paid memberships</strong> get a secure payment link at the same time. Nothing is charged before then.</li>
            </ol>
          </div>
          <div className="form-aside__card form-aside__card--sand">
            <h2>Questions?</h2>
            <p>Not sure which membership suits you? <Link href="/membership">Compare what each one includes</Link> or <Link href="/contact">send us a message</Link>.</p>
            <p>Already a member? <Link href="/members">Sign in</Link>.</p>
          </div>
        </aside>
      </div>
    </>
  )
}
