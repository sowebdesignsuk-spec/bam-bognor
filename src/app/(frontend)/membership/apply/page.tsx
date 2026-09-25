import type { Metadata } from 'next'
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
  const tiers = await payload.find({ collection: 'membership-tiers', where: { active: { equals: true } }, sort: 'sortOrder', limit: 20, depth: 0 })
  const options: TierOption[] = tiers.docs.map((t) => ({
    slug: t.slug ?? String(t.id),
    name: t.name,
    price: t.isPaid ? `£${t.annualPrice ?? '?'} a year` : 'Free',
    description: t.description,
    concession: Boolean(t.requiresConcessionDeclaration),
    organisation: Boolean(t.forOrganisations),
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
      <div className="form-page">
        <ApplyForm tiers={options} initialTier={tier} siteKey={turnstileSiteKey()} />
      </div>
    </>
  )
}
