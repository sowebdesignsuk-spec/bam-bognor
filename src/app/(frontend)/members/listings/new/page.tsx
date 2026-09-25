import type { Metadata } from 'next'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { NewListingForm } from '@/components/listings/NewListingForm'
import { getViewer } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'
import { turnstileSiteKey } from '@/lib/spam'

export const metadata: Metadata = { title: 'Add your listing', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function NewListingPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type: t } = await searchParams
  const type = t === 'organisation' ? 'organisation' : 'venue'
  const payload = await getPayloadClient()
  const viewer = await getViewer()
  const types = await payload.find({ collection: type === 'venue' ? 'venue-types' : 'organisation-types', sort: 'name', limit: 50, depth: 0 })
  return (
    <>
      <DetailHero
        back={{ href: type === 'venue' ? '/venues' : '/organisations', label: type === 'venue' ? 'Venue directory' : 'Organisations' }}
        tagline="get listed for free"
        title={type === 'venue' ? 'Add your venue' : 'Add your organisation'}
        intro={`Can’t find your ${type} in the directory? Add it here. A BAM volunteer checks new listings before they appear.`}
        image={`/brand/explore/${type === 'venue' ? 'venues' : 'organisations'}.jpg`}
      />
      <div className="form-page form-layout">
        {viewer.kind === 'staff' ? (
          <p className="notice">You’re signed in as BAM staff: add listings in the admin area instead.</p>
        ) : (
          <NewListingForm type={type} types={types.docs.map((x: any) => ({ id: x.id, name: x.name }))} signedIn={viewer.kind === 'member'} siteKey={turnstileSiteKey()} />
        )}
        <aside className="form-aside">
          <div className="form-aside__card">
            <h2>Already listed?</h2>
            <p>Search the {type === 'venue' ? 'venue directory' : 'organisations directory'} first. If your {type} is there, open it and choose “Claim this listing” instead.</p>
          </div>
        </aside>
      </div>
    </>
  )
}
