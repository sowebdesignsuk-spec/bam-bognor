import type { Payload } from 'payload'
import React from 'react'

/**
 * Shown at the top of the /admin dashboard: the things volunteers need to act on,
 * as big obvious buttons (plan §3.3 "simplified admin").
 */
export async function ReviewQueue({ payload }: { payload: Payload }) {
  const [pendingEvents, newApplications, infoRequested] = await Promise.all([
    payload.count({ collection: 'events', where: { status: { equals: 'pending' } }, overrideAccess: true }),
    payload.count({ collection: 'membership-applications', where: { status: { equals: 'new' } }, overrideAccess: true }),
    payload.count({ collection: 'membership-applications', where: { status: { equals: 'more_info_requested' } }, overrideAccess: true }),
  ])

  const tiles = [
    {
      label: 'Events waiting for review',
      count: pendingEvents.totalDocs,
      href: '/admin/collections/events?where[status][equals]=pending',
    },
    {
      label: 'New membership applications',
      count: newApplications.totalDocs,
      href: '/admin/collections/membership-applications?where[status][equals]=new',
    },
    {
      label: 'Applications awaiting more info',
      count: infoRequested.totalDocs,
      href: '/admin/collections/membership-applications?where[status][equals]=more_info_requested',
    },
  ]

  const quick = [
    { label: '+ Add an event', href: '/admin/collections/events/create' },
    { label: '+ Write a news article', href: '/admin/collections/posts/create' },
    { label: '+ Add a venue', href: '/admin/collections/venues/create' },
    { label: '+ Add an organisation', href: '/admin/collections/organisations/create' },
  ]

  return (
    <section aria-labelledby="bam-queue" style={{ marginBottom: 32 }}>
      <h2 id="bam-queue" style={{ marginBottom: 12 }}>Needs your attention</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {tiles.map((t) => (
          <a
            key={t.label}
            href={t.href}
            style={{
              display: 'block',
              padding: 16,
              borderRadius: 8,
              textDecoration: 'none',
              border: '1px solid var(--theme-elevation-150)',
              background: t.count > 0 ? 'var(--theme-warning-100)' : 'var(--theme-elevation-50)',
              color: 'var(--theme-text)',
            }}
          >
            <span style={{ fontSize: 32, fontWeight: 700, display: 'block' }}>{t.count}</span>
            <span>{t.label}</span>
          </a>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
        {quick.map((q) => (
          <a key={q.href} href={q.href} className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }}>
            {q.label}
          </a>
        ))}
      </div>
    </section>
  )
}
