import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { InviteForm } from '@/components/listings/InviteForm'
import { ListingForm } from '@/components/listings/ListingForm'
import { richTextToText } from '@/lib/datetime'
import { removeManager } from '@/lib/listingActions'
import { canManage, LISTING_COLLECTION, memberTier, tierManagerLimit } from '@/lib/listings'
import { getListingViews } from '@/lib/listingViews'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient, mediaUrl } from '@/lib/site'

export const metadata: Metadata = { title: 'Manage my listing', robots: { index: false } }
export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export default async function ManageListingPage({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ saved?: string; added?: string; joined?: string }> }) {
  const { type, id } = await params
  const sp = await searchParams
  if (type !== 'venue' && type !== 'organisation') notFound()
  const me = await requireMember(`/members/listing/${type}/${id}`)
  const payload = await getPayloadClient()
  if (!(await canManage(payload, me.id, type, id))) notFound()

  const coll = LISTING_COLLECTION[type]
  const [doc, published, types, facilities, access, views, pendingClaim, invites]: any[] = await Promise.all([
    payload.findByID({ collection: coll, id, depth: 1, draft: true, overrideAccess: true }),
    payload.find({ collection: coll, where: { and: [{ id: { equals: id } }, { _status: { equals: 'published' } }] }, limit: 1, depth: 0, overrideAccess: true }),
    payload.find({ collection: type === 'venue' ? 'venue-types' : 'organisation-types', sort: 'name', limit: 50, depth: 0 }),
    type === 'venue' ? payload.find({ collection: 'facilities', sort: 'name', limit: 50, depth: 0 }) : { docs: [] },
    type === 'venue' ? payload.find({ collection: 'accessibility-features', sort: 'name', limit: 50, depth: 0 }) : { docs: [] },
    getListingViews(payload, type, id),
    payload.find({ collection: 'listing-claims', where: { and: [{ [type]: { equals: id } }, { status: { equals: 'pending' } }] }, limit: 1, depth: 0, overrideAccess: true }),
    payload.find({ collection: 'listing-invites', where: { and: [{ [type]: { equals: id } }, { acceptedBy: { exists: false } }, { expiresAt: { greater_than: new Date().toISOString() } }] }, limit: 5, depth: 0, overrideAccess: true }),
  ])
  const live = published.docs.length > 0
  const managerLimit = tierManagerLimit(await memberTier(payload, me.id))
  const managers: any[] = (doc.managers ?? []).filter((m: any) => typeof m === 'object')
  const photos = ((type === 'venue' ? doc.images : doc.gallery) ?? [])
    .filter((m: any) => m && typeof m === 'object')
    .map((m: any) => ({ id: m.id, url: mediaUrl(m, 'thumbnail') ?? mediaUrl(m) ?? '' }))
  const publicUrl = `/${type === 'venue' ? 'venues' : 'organisations'}/${doc.slug}`
  const opts = (r: any) => r.docs.map((x: any) => ({ id: x.id, name: x.name }))

  const initial = {
    id: doc.id,
    name: doc.name,
    shortDescription: doc.shortDescription ?? '',
    about: richTextToText(doc.about),
    description: richTextToText(doc.description),
    activities: doc.activities ?? '',
    types: ((type === 'venue' ? doc.venueType : doc.organisationType) ?? []).map((t: any) => String(idOf(t))),
    capacity: doc.capacity ?? '',
    line1: doc.address?.line1 ?? '',
    line2: doc.address?.line2 ?? '',
    town: doc.address?.town ?? '',
    postcode: doc.address?.postcode ?? '',
    area: doc.area ?? '',
    parking: doc.parking ?? '',
    publicTransport: doc.publicTransport ?? '',
    facilities: (doc.facilities ?? []).map((t: any) => String(idOf(t))),
    access: (doc.accessibilityFeatures ?? []).map((t: any) => String(idOf(t))),
    performanceFacilities: doc.performanceFacilities ?? '',
    accessibilityNotes: doc.accessibilityNotes ?? '',
    otherInfo: doc.otherInfo ?? '',
    contactName: doc.contact?.name ?? '',
    contactEmail: doc.contact?.email ?? '',
    contactPhone: doc.contact?.phone ?? '',
    website: doc.website ?? '',
    socials: (doc.socials ?? []).map((s: any) => ({ platform: s.platform, url: s.url })),
    photos,
    logoUrl: type === 'organisation' ? mediaUrl(doc.logo, 'thumbnail') ?? mediaUrl(doc.logo) : null,
  }

  return (
    <>
      <DetailHero back={{ href: '/members', label: 'My dashboard' }} tagline={type === 'venue' ? 'your venue' : 'your organisation'} title={doc.name} intro={live ? 'Changes you save here go live on the website straight away.' : 'Your listing will appear on the website once BAM has approved it. You can fill in the details now.'} />
      <div className="form-page form-layout">
        <div>
          {sp.saved && <p className="form-success" role="status">{live ? 'Saved. Your changes are now on the website.' : 'Saved. Your listing will go live once BAM has approved it.'}</p>}
          {sp.added && <p className="form-success" role="status">Thanks! We’ve sent your new listing to BAM. Add photos and details below while you wait.</p>}
          {sp.joined && <p className="form-success" role="status">Welcome! You can now help manage {doc.name}.</p>}
          <ListingForm type={type} initial={initial} types={opts(types)} facilities={opts(facilities)} access={opts(access)} />
        </div>
        <aside className="form-aside">
          <div className="form-aside__card">
            <h2>Your listing</h2>
            <p>
              <span className={`pill pill--${live ? 'published' : 'pending'}`}>{live ? 'Live' : pendingClaim.docs.length ? 'Waiting for approval' : 'Not listed yet'}</span>
            </p>
            {live && <p><Link href={publicUrl}>View your public page</Link></p>}
            <div className="listing-stats">
              <div><strong>{views.thisMonth}</strong><span>views this month</span></div>
              <div><strong>{views.lastMonth}</strong><span>last month</span></div>
            </div>
            {live && <p><Link className="button button--small" href="/members/events/new">Add an event</Link></p>}
          </div>
          <div className="form-aside__card">
            <h2>Managers</h2>
            <ul className="managers">
              {managers.map((m) => (
                <li key={m.id}>
                  <span>
                    {m.name}
                    {String(m.id) === String(me.id) && <em> (you)</em>}
                  </span>
                  <form action={removeManager}>
                    <input type="hidden" name="type" value={type} />
                    <input type="hidden" name="id" value={doc.id} />
                    <input type="hidden" name="memberId" value={m.id} />
                    <button type="submit" className="link-button">{String(m.id) === String(me.id) ? 'Leave' : 'Remove'}</button>
                  </form>
                </li>
              ))}
            </ul>
            {invites.docs.length > 0 && <p className="bam-form__hint">Waiting to accept: {invites.docs.map((i: any) => i.email).join(', ')}</p>}
            {managers.length + invites.docs.length < managerLimit ? (
              <InviteForm type={type} id={doc.id} />
            ) : (
              <p className="bam-form__hint">
                {managerLimit === 1 ? 'Your membership allows one person to manage this listing.' : `Your membership allows up to ${managerLimit} people to manage this listing.`}
              </p>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}
