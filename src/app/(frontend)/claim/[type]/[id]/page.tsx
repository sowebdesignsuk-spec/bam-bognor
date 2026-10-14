import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { ClaimForm } from '@/components/listings/ClaimForm'
import { memberTier, tierAllowsListing } from '@/lib/listings'
import { getViewer } from '@/lib/memberAuth'
import { getPayloadClient, mediaUrl } from '@/lib/site'
import { turnstileSiteKey } from '@/lib/spam'

export const metadata: Metadata = { title: 'Claim this listing', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function ClaimPage({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params
  if (type !== 'venue' && type !== 'organisation') notFound()
  const payload = await getPayloadClient()
  const listing: any = await payload.findByID({ collection: type === 'venue' ? 'venues' : 'organisations', id, depth: 1 }).catch(() => null)
  if (!listing) notFound()
  const viewer = await getViewer()
  const back = { href: `/${type === 'venue' ? 'venues' : 'organisations'}/${listing.slug}`, label: listing.name }
  const img = mediaUrl(type === 'venue' ? listing.images?.[0] : listing.logo, 'card')
  const managed = (listing.managers ?? []).length > 0
  const blocked = viewer.kind === 'member' && !tierAllowsListing(await memberTier(payload, viewer.member.id), type)

  return (
    <>
      <DetailHero
        back={back}
        tagline={type === 'venue' ? 'is this your venue?' : 'is this your organisation?'}
        title={`Claim ${listing.name}`}
        intro="Manage your listing for free: update the details and photos, add your events and see how many people view it."
        image={img ?? '/brand/explore/' + (type === 'venue' ? 'venues' : 'organisations') + '.jpg'}
      />
      <div className="form-page form-layout">
        {managed ? (
          <div className="empty empty--big">
            <h2>This listing already has a manager</h2>
            <p>Ask them to invite you from their member area, or <Link href="/contact">contact BAM</Link> if you think something’s wrong.</p>
          </div>
        ) : blocked ? (
          <p className="notice">
            Your membership is for {type === 'venue' ? 'organisations' : 'venues'} only, so it can’t be used to manage {type === 'venue' ? 'a venue' : 'an organisation'}. <Link href="/contact">Contact BAM</Link> if you need to change your membership.
          </p>
        ) : viewer.kind === 'staff' ? (
          <p className="notice">You’re signed in as BAM staff. Manage this listing in the <Link href={`/admin/collections/${type === 'venue' ? 'venues' : 'organisations'}/${listing.id}`}>admin area</Link>.</p>
        ) : (
          <ClaimForm type={type} id={listing.id} name={listing.name} signedIn={viewer.kind === 'member'} siteKey={turnstileSiteKey()} />
        )}
        <aside className="form-aside" aria-label="How claiming works">
          <div className="form-aside__card">
            <h2>How it works</h2>
            <ol className="form-aside__steps">
              <li><strong>Send your claim.</strong> It’s free, and takes a minute.</li>
              <li><strong>We check it.</strong> A BAM volunteer confirms you run {listing.name}, usually within a few days.</li>
              <li><strong>You’re in.</strong> Update the listing from your member area. Changes go live straight away.</li>
            </ol>
          </div>
          <div className="form-aside__card form-aside__card--sand">
            <h2>What you can do</h2>
            <ul className="tier__perks">
              <li>Edit details, photos and contact information</li>
              <li>Add up to 2 events a year (unlimited with Plus Organisation)</li>
              <li>Invite up to 2 colleagues to help</li>
              <li>See how many people view your listing</li>
              <li>Get a “Verified” badge</li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  )
}
