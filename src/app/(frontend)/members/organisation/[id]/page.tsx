import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { richTextToText } from '@/lib/datetime'
import { getAllowance } from '@/lib/membership'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient, mediaUrl } from '@/lib/site'
import { OrgForm } from './OrgForm'

export const metadata: Metadata = { title: 'Edit my organisation', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function EditOrganisationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const me = await requireMember(`/members/organisation/${id}`)
  const payload = await getPayloadClient()
  const allowance = await getAllowance(payload, me.id)
  const mine = (allowance.member.organisations ?? []).map((o: any) => String(typeof o === 'object' ? o.id : o))
  if (!mine.includes(String(id))) notFound()

  const back = { href: '/members', label: 'My dashboard' }
  if (!allowance.active || !allowance.tier?.permissions?.canManageOrganisation) {
    return (
      <>
        <DetailHero back={back} title="Edit my organisation" />
        <div className="form-page">
          <div className="upgrade upgrade--big">
            <h2>Organisation profiles are part of Plus</h2>
            <p>Upgrade to a Plus membership to manage your organisation’s page in the directory.</p>
            <div className="cta-row"><Link className="button" href="/membership">See memberships</Link></div>
          </div>
        </div>
      </>
    )
  }

  // Load the latest version, including changes still waiting for review.
  const [org, types, published] = await Promise.all([
    payload.findByID({ collection: 'organisations', id, depth: 1, draft: true, overrideAccess: true }),
    payload.find({ collection: 'organisation-types', sort: 'name', limit: 50, depth: 0 }),
    payload.find({ collection: 'organisations', where: { id: { equals: id } }, depth: 0, limit: 1, overrideAccess: true }),
  ])
  const isLive = published.docs[0]?._status === 'published'
  const waiting = org._status === 'draft'

  return (
    <>
      <DetailHero back={back} tagline="your corner of bam" title={org.name} intro="Update your organisation’s page in the BAM directory. An editor checks changes before they go live." />
      <div className="form-page">
        {waiting && (
          <p className="bam-form__callout" role="status">
            {isLive
              ? 'You have changes waiting for BAM to review. The live page shows the previous version until they’re approved.'
              : 'Your organisation isn’t listed yet. BAM will publish it once an editor has checked the details.'}
          </p>
        )}
        {isLive && <p className="bam-form__hint" style={{ marginBottom: 16 }}><Link href={`/organisations/${org.slug}`}>View your live page</Link></p>}
        <OrgForm
          types={types.docs.map((t) => ({ id: t.id, name: t.name }))}
          initial={{
            id: org.id,
            name: org.name,
            shortDescription: org.shortDescription ?? '',
            about: richTextToText(org.about),
            activities: org.activities ?? '',
            contactName: org.contact?.name ?? '',
            contactEmail: org.contact?.email ?? '',
            contactPhone: org.contact?.phone ?? '',
            website: org.website ?? '',
            types: (org.organisationType ?? []).map((t: any) => String(typeof t === 'object' ? t.id : t)),
            socials: (org.socials ?? []).map((s) => ({ platform: s.platform, url: s.url })),
            logoUrl: mediaUrl(org.logo, 'thumbnail') ?? mediaUrl(org.logo),
          }}
        />
      </div>
    </>
  )
}
