import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { getAllowance } from '@/lib/membership'
import { requireMember } from '@/lib/memberAuth'
import { getPayloadClient } from '@/lib/site'
import { EventForm } from './EventForm'

export const metadata: Metadata = { title: 'Submit an event', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function NewEventPage() {
  const me = await requireMember('/members/events/new')
  const payload = await getPayloadClient()
  const allowance = await getAllowance(payload, me.id)
  const orgIds = (allowance.member.organisations ?? []).map((o: any) => (typeof o === 'object' ? o.id : o))
  const [venues, categories, orgs] = await Promise.all([
    payload.find({ collection: 'venues', sort: 'name', limit: 500, depth: 0, select: { name: true } }),
    payload.find({ collection: 'event-categories', sort: 'name', limit: 100, depth: 0 }),
    orgIds.length
      ? payload.find({ collection: 'organisations', where: { id: { in: orgIds } }, limit: 10, depth: 0, overrideAccess: true, draft: true, select: { name: true } })
      : Promise.resolve({ docs: [] as any[] }),
  ])

  const hero = (
    <DetailHero back={{ href: '/members', label: 'My dashboard' }} tagline="get it on the map" title="Submit an event" intro="Tell us about your event. A BAM editor will check it and publish it on What’s On, usually within a couple of days." image="/brand/explore/whats-on.jpg" />
  )

  if (!allowance.canSubmit) {
    return (
      <>
        {hero}
        <div className="form-page">
          {allowance.blockedReason === 'limit_reached' ? (
            <div className="upgrade upgrade--big">
              <h2>You’ve used your free event listings</h2>
              <p>Basic membership includes {allowance.limit} events a year, and you’ve used them all. Upgrade to Plus for unlimited events, homepage features and a directory listing. It’s £20 a year, or £10 with the concession rate.</p>
              <div className="cta-row"><Link className="button" href="/membership">Upgrade to Plus</Link><Link className="button button--ghost" href="/members">Back to my dashboard</Link></div>
            </div>
          ) : (
            <p className="empty">
              {allowance.blockedReason === 'inactive'
                ? 'You can submit events once your membership is active.'
                : 'Your membership type doesn’t include event listings.'}{' '}
              <Link href="/members">Back to my dashboard</Link>
            </p>
          )}
        </div>
      </>
    )
  }

  const remainingText =
    allowance.remaining !== null
      ? `You can list ${allowance.remaining} more ${allowance.remaining === 1 ? 'event' : 'events'} this membership year on ${allowance.tier?.name}.`
      : undefined

  return (
    <>
      {hero}
      <div className="form-page">
        <EventForm
          venues={venues.docs.map((x) => ({ id: x.id, name: x.name }))}
          categories={categories.docs.map((x) => ({ id: x.id, name: x.name }))}
          organisations={orgs.docs.map((x: any) => ({ id: x.id, name: x.name }))}
          canFeature={Boolean(allowance.tier?.permissions?.canRequestFeatured)}
          remainingText={remainingText}
        />
      </div>
    </>
  )
}
