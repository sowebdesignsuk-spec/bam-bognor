import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { Icon } from '@/components/Icons'
import { getAllowance } from '@/lib/membership'
import { getViewer } from '@/lib/memberAuth'
import { formatDate, getPayloadClient, relName } from '@/lib/site'
import { signOut } from './actions'
import { SignInForm } from './forms'

export const metadata: Metadata = { title: 'Member area', robots: { index: false } }
export const dynamic = 'force-dynamic'

type SP = Promise<{ next?: string; welcome?: string; signedout?: string; submitted?: string }>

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
  const orgIds = (member.organisations ?? []).map((o: any) => (typeof o === 'object' ? o.id : o))
  const [events, orgs] = await Promise.all([
    payload.find({ collection: 'events', where: { submittedBy: { equals: member.id } }, sort: '-createdAt', limit: 50, depth: 1, overrideAccess: true }),
    orgIds.length
      ? payload.find({ collection: 'organisations', where: { id: { in: orgIds } }, limit: 10, depth: 0, overrideAccess: true, draft: true })
      : Promise.resolve({ docs: [] as any[] }),
  ])
  const live = orgIds.length
    ? await payload.find({ collection: 'organisations', where: { and: [{ id: { in: orgIds } }, { _status: { equals: 'published' } }] }, limit: 10, depth: 0, overrideAccess: true, select: { name: true } })
    : { docs: [] as any[] }
  const liveIds = new Set(live.docs.map((d: any) => d.id))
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

        {tier?.permissions?.canManageOrganisation && (
          <section className="dash-card dash-card--wide" aria-labelledby="orgs-h">
            <h2 id="orgs-h">My organisation</h2>
            {orgs.docs.length ? (
              <ul className="my-events">
                {orgs.docs.map((o) => {
                  const live = liveIds.has(o.id)
                  const pending = o._status === 'draft'
                  return (
                    <li key={o.id}>
                      <div>
                        <strong>{live ? <Link href={`/organisations/${o.slug}`}>{o.name}</Link> : o.name}</strong>
                        <span className="my-events__meta">
                          {live ? (pending ? 'Your latest changes are waiting for BAM to review' : 'Listed in the directory') : 'BAM will list it once an editor has checked it'}
                        </span>
                      </div>
                      <span className="my-org__actions">
                        <span className={`pill pill--${live && !pending ? 'published' : 'pending'}`}>{live ? (pending ? 'Changes pending' : 'Live') : 'Being prepared'}</span>
                        <Link className="button button--ghost button--small" href={`/members/organisation/${o.id}`}>Edit</Link>
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="empty">No organisation linked yet. <Link href="/contact">Contact BAM</Link> to add your group to the directory.</p>
            )}
          </section>
        )}
      </div>
    </>
  )
}
