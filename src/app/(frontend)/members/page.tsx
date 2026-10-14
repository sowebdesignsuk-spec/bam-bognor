import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { Icon } from '@/components/Icons'
import { getManagedListings } from '@/lib/listings'
import { getAllowance } from '@/lib/membership'
import { tierAllowsListing } from '@/lib/listings'
import { getViewer } from '@/lib/memberAuth'
import { formatDate, getPayloadClient, relName } from '@/lib/site'
import { signOut } from './actions'
import { SignInForm } from './forms'

export const metadata: Metadata = { title: 'Member area', robots: { index: false } }
export const dynamic = 'force-dynamic'

type SP = Promise<{ next?: string; welcome?: string; signedout?: string; submitted?: string; claimed?: string }>

export default async function MembersPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const viewer = await getViewer()

  if (viewer.kind !== 'member') {
    return (
      <>
        <DetailHero tagline="welcome back" title="Member area" intro="Sign in to add events to What’s On, see how your submissions are doing and keep your details up to date." image="/brand/explore/membership.jpg" />
        {sp.signedout && <p className="form-success auth-note" role="status">You’ve signed out.</p>}
        {viewer.kind === 'staff' && (
          <p className="notice">You’re signed in to the admin as {viewer.email}. Staff accounts use the <Link href="/admin">admin area</Link>; this page is for BAM members.</p>
        )}
        <div className="auth-layout">
          <SignInForm next={sp.next} />
          <aside className="auth-aside">
            <h2>Not a member yet?</h2>
            <p>Membership is free to start. Artists, musicians, groups and venues are all welcome.</p>
            <ul className="tier__perks">
              <li><Icon name="check" size={18} /> List your events on What’s On</li>
              <li><Icon name="check" size={18} /> Get the BAM newsletter</li>
              <li><Icon name="check" size={18} /> Connect with Bognor’s creative community</li>
            </ul>
            <div className="cta-row">
              <Link className="button" href="/membership/apply">Apply to join</Link>
              <Link className="button button--ghost" href="/membership">Compare memberships</Link>
            </div>
          </aside>
        </div>
      </>
    )
  }

  const payload = await getPayloadClient()
  const allowance = await getAllowance(payload, viewer.member.id)
  const { member, tier } = allowance
  const [events, managed, claims] = await Promise.all([
    payload.find({ collection: 'events', where: { submittedBy: { equals: member.id } }, sort: '-createdAt', limit: 50, depth: 1, overrideAccess: true }),
    getManagedListings(payload, member.id),
    payload.find({ collection: 'listing-claims', where: { and: [{ member: { equals: member.id } }, { kind: { equals: 'claim' } }, { status: { in: ['pending', 'rejected'] } }] }, sort: '-createdAt', limit: 10, depth: 1, overrideAccess: true }),
  ])
  const listings = [...managed.venues.map((l) => ({ ...l, _type: 'venue' as const })), ...managed.organisations.map((l) => ({ ...l, _type: 'organisation' as const }))]
  const liveIds = new Set<string>()
  for (const t of ['venue', 'organisation'] as const) {
    const ids = listings.filter((l) => l._type === t).map((l) => l.id)
    if (!ids.length) continue
    const pub = await payload.find({ collection: t === 'venue' ? 'venues' : 'organisations', where: { and: [{ id: { in: ids } }, { _status: { equals: 'published' } }] }, limit: 20, depth: 0, overrideAccess: true, select: { name: true } })
    pub.docs.forEach((d: any) => liveIds.add(`${t}-${d.id}`))
  }
  const firstName = member.name.split(/\s+/)[0]
  const statusLabel: Record<string, string> = {
    awaiting_payment: 'Awaiting payment',
    active: 'Active',
    past_due: 'Payment overdue',
    lapsed: 'Lapsed',
    cancelled: 'Cancelled',
    suspended: 'Suspended',
  }
  const eventStatus: Record<string, string> = { pending: 'Waiting for review', published: 'Live', rejected: 'Not approved' }

  return (
    <>
      <section className="dash-hero bleed">
        <div className="dash-hero__inner">
          <div>
            <p className="script dhero__tagline" aria-hidden="true">{sp.welcome ? 'welcome aboard!' : 'hello again'}</p>
            <h1 id="page-title">Hi {firstName}</h1>
            <p className="dhero__intro">{tier?.name ?? 'BAM'} member{member.memberSince ? ` since ${formatDate(member.memberSince)}` : ''}</p>
          </div>
          <div className="cta-row">
            {allowance.canSubmit && <Link className="button" href="/members/events/new"><Icon name="calendar" size={18} /> Submit an event</Link>}
            <Link className="button button--ghost" href="/members/profile">Edit my details</Link>
            <form action={signOut}><button type="submit" className="button button--ghost">Sign out</button></form>
          </div>
        </div>
      </section>

      {sp.claimed && <p className="form-success auth-note" role="status">Thanks! Your claim has been sent to BAM. We’ll let you know when it’s approved, usually within a few days.</p>}
      {sp.submitted && <p className="form-success auth-note" role="status">Thanks! Your event has been sent to BAM for review. We’ll email you when it’s live.</p>}

      <div className="dash-grid">
        <section className="dash-card" aria-labelledby="membership-h">
          <h2 id="membership-h">Your membership</h2>
          <dl className="dash-list">
            <div><dt>Type</dt><dd>{tier?.name ?? '—'}{tier?.isPaid ? ` (£${tier.annualPrice} a year)` : ' (free)'}</dd></div>
            <div><dt>Status</dt><dd><span className={`pill pill--${member.membershipStatus}`}>{statusLabel[member.membershipStatus] ?? member.membershipStatus}</span></dd></div>
            {member.billing?.currentPeriodEnd && <div><dt>Renews</dt><dd>{formatDate(member.billing.currentPeriodEnd)}</dd></div>}
          </dl>
          {member.membershipStatus === 'awaiting_payment' && (
            <p className="dash-note">Your membership starts once your first payment is made. We’ll email you a secure payment link shortly.</p>
          )}
          {!tier?.isPaid && (
            <p className="dash-note">Want unlimited events, featured spots and a directory listing? <Link href="/membership">See Plus membership</Link>.</p>
          )}
        </section>

        <section className="dash-card" aria-labelledby="allowance-h">
          <h2 id="allowance-h">Events this year</h2>
          {allowance.limit === null ? (
            <p className="dash-big"><strong>{allowance.used}</strong> submitted <span>Unlimited on {tier?.name}</span></p>
          ) : (
            <>
              <p className="dash-big"><strong>{allowance.used} of {allowance.limit}</strong> used</p>
              <div className="bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (allowance.used / Math.max(1, allowance.limit)) * 100)}%` }} /></div>
            </>
          )}
          <p className="bam-form__hint">Your membership year runs {formatDate(allowance.yearStart.toISOString())} to {formatDate(allowance.yearEnd.toISOString())}.</p>
          {allowance.blockedReason === 'limit_reached' && (
            <div className="upgrade">
              <p><strong>You’ve used your free event listings for this year.</strong> Upgrade to Plus for unlimited events, from £10 a year with the concession rate.</p>
              <Link className="button" href="/membership">Upgrade to Plus</Link>
            </div>
          )}
          {allowance.blockedReason === 'inactive' && <p className="dash-note">You can submit events once your membership is active.</p>}
          {allowance.canSubmit && <Link className="button" href="/members/events/new">Submit an event</Link>}
        </section>

        <section className="dash-card dash-card--wide" aria-labelledby="events-h">
          <h2 id="events-h">My events</h2>
          {events.docs.length ? (
            <ul className="my-events">
              {events.docs.map((ev) => (
                <li key={ev.id}>
                  <div>
                    <strong>{ev.status === 'published' ? <Link href={`/whats-on/${ev.slug}`}>{ev.title}</Link> : ev.title}</strong>
                    <span className="my-events__meta">{formatDate(ev.startDateTime)}{relName(ev.venue) ? ` · ${relName(ev.venue)}` : ''}{ev.featureRequested ? ' · Feature requested' : ''}</span>
                    {ev.status === 'rejected' && ev.rejectionReason && <span className="my-events__reason">{ev.rejectionReason}</span>}
                  </div>
                  <span className={`pill pill--${ev.status}`}>{eventStatus[ev.status] ?? ev.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">You haven’t submitted any events yet.{allowance.canSubmit && <> <Link href="/members/events/new">Submit your first one</Link>.</>}</p>
          )}
        </section>

        <section className="dash-card dash-card--wide" aria-labelledby="listings-h">
          <h2 id="listings-h">My venues and organisations</h2>
          {listings.length ? (
            <ul className="my-events">
              {listings.map((l) => {
                const live = liveIds.has(`${l._type}-${l.id}`)
                return (
                  <li key={`${l._type}-${l.id}`}>
                    <div>
                      <strong>{live ? <Link href={`/${l._type === 'venue' ? 'venues' : 'organisations'}/${l.slug}`}>{l.name}</Link> : l.name}</strong>
                      <span className="my-events__meta">{l._type === 'venue' ? 'Venue' : 'Organisation'} · {live ? 'Listed in the directory' : 'Waiting for BAM to approve'}</span>
                    </div>
                    <span className="my-org__actions">
                      <span className={`pill pill--${live ? 'published' : 'pending'}`}>{live ? 'Live' : 'Waiting'}</span>
                      <Link className="button button--ghost button--small" href={`/members/listing/${l._type}/${l.id}`}>Manage</Link>
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="empty">You don’t manage any listings yet. Find your venue or organisation in the directory and choose “Claim this listing”, or add a new one.</p>
          )}
          {claims.docs.length > 0 && (
            <ul className="my-events">
              {claims.docs.map((c: any) => {
                const l = c.venue || c.organisation
                return (
                  <li key={c.id}>
                    <div>
                      <strong>Claim: {typeof l === 'object' ? l?.name : 'listing'}</strong>
                      <span className="my-events__meta">{c.status === 'pending' ? 'A BAM volunteer will check your claim soon' : c.messageToClaimant || 'We couldn’t approve this claim'}</span>
                    </div>
                    <span className={`pill pill--${c.status === 'pending' ? 'pending' : 'rejected'}`}>{c.status === 'pending' ? 'Being checked' : 'Not approved'}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="cta-row">
            {tierAllowsListing(tier, 'venue') && <Link className="button button--ghost button--small" href="/members/listings/new?type=venue">Add a venue</Link>}
            {tierAllowsListing(tier, 'organisation') && <Link className="button button--ghost button--small" href="/members/listings/new?type=organisation">Add an organisation</Link>}
          </div>
        </section>
      </div>
    </>
  )
}
