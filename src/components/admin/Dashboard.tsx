import { Gutter } from '@payloadcms/ui'
import type { Payload } from 'payload'
import React from 'react'
import { SampleContent } from './SampleContent'
import { VenueImport } from './VenueImport'
import { getDonationTotals } from '../../lib/donations/service'

/**
 * BAM admin dashboard: written for volunteers of any ability.
 * Plain-English sections, big buttons, and a "needs your attention" list first.
 */

type Props = { payload: Payload; user?: any }

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
const ICONS = {
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  news: 'M4 4h13a1 1 0 0 1 1 1v14a1 1 0 0 0 2 0V8M4 4v15a1 1 0 0 0 1 1h14M8 8h6M8 12h6M8 16h4',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5a1.5 1.5 0 1 0 0-.01',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
}

const greeting = () => {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }).format(new Date()))
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export async function Dashboard({ payload, user }: Props) {
  const isAdmin = user?.collection === 'users' && user?.roles?.includes('admin')
  const count = (collection: any, where?: any) =>
    payload.count({ collection, where, overrideAccess: true }).then((r) => r.totalDocs).catch(() => 0)
  const now = new Date().toISOString()

  const [pendingEvents, newApps, infoApps, upcoming, venues, orgs, posts, pages, media, members, apps, tiers] = await Promise.all([
    count('events', { status: { equals: 'pending' } }),
    count('membership-applications', { status: { equals: 'new' } }),
    count('membership-applications', { status: { equals: 'more_info_requested' } }),
    count('events', { and: [{ status: { equals: 'published' } }, { listUntil: { greater_than_equal: now } }] }),
    count('venues'),
    count('organisations'),
    count('posts'),
    count('pages'),
    count('media'),
    count('members'),
    count('membership-applications'),
    count('membership-tiers'),
  ])

  const donationTotals = await getDonationTotals(payload).catch(() => ({ raised: 0, donors: 0, monthlySupporters: 0 }))
  const pendingClaims = await count('listing-claims', { status: { equals: 'pending' } })
  const [orgChanges, newMessages] = await Promise.all([
    payload
      .findVersions({ collection: 'organisations', where: { and: [{ latest: { equals: true } }, { 'version._status': { equals: 'draft' } }] }, limit: 0, overrideAccess: true, depth: 0 })
      .then((r) => r.totalDocs)
      .catch(() => 0),
    count('form-submissions', { handled: { not_equals: true } }),
  ])

  const todo = [
    { n: pendingEvents, one: 'event is waiting for you to check', many: 'events are waiting for you to check', href: '/admin/collections/events?where[status][equals]=pending', cta: 'Review events' },
    { n: newApps, one: 'new membership application', many: 'new membership applications', href: '/admin/collections/membership-applications?where[status][equals]=new', cta: 'Review applications' },
    { n: pendingClaims, one: 'venue or organisation claim to check', many: 'venue and organisation claims to check', href: '/admin/collections/listing-claims?where[status][equals]=pending', cta: 'Review claims' },
    { n: orgChanges, one: 'organisation profile has changes to check', many: 'organisation profiles have changes to check', href: '/admin/collections/organisations', cta: 'Review changes' },
    { n: newMessages, one: 'new message from the contact form', many: 'new messages from the contact form', href: '/admin/collections/form-submissions?where[handled][not_equals]=true', cta: 'Read messages' },
    { n: infoApps, one: 'application is waiting for the applicant to reply', many: 'applications are waiting for applicants to reply', href: '/admin/collections/membership-applications?where[status][equals]=more_info_requested', cta: 'View' },
  ].filter((t) => t.n > 0)

  const actions = [
    { label: 'Add an event', desc: "Put something on the What's On listings", href: '/admin/collections/events/create', icon: ICONS.calendar },
    { label: 'Write a news story', desc: 'Share news, interviews or announcements', href: '/admin/collections/posts/create', icon: ICONS.news },
    { label: 'Add a venue', desc: 'Add a place to the venue directory', href: '/admin/collections/venues/create', icon: ICONS.pin },
    { label: 'Add an organisation', desc: 'Add a group or society to the directory', href: '/admin/collections/organisations/create', icon: ICONS.people },
    { label: 'Membership applications', desc: 'See who has applied to join BAM', href: '/admin/collections/membership-applications', icon: ICONS.inbox },
    { label: 'Upload images', desc: 'Add photos and posters to the image library', href: '/admin/collections/media/create', icon: ICONS.image },
  ]

  type Item = { label: string; desc: string; href: string; n?: number; adminOnly?: boolean }
  const sections: { title: string; intro: string; items: Item[] }[] = [
    {
      title: "What's On",
      intro: 'The listings people see on the website.',
      items: [
        { label: 'Events', desc: `${upcoming} upcoming on the website`, href: '/admin/collections/events', n: pendingEvents || undefined },
        { label: 'Venues', desc: `${venues} in the venue directory`, href: '/admin/collections/venues' },
        { label: 'Organisations', desc: `${orgs} in the organisations directory`, href: '/admin/collections/organisations' },
      ],
    },
    {
      title: 'Donations',
      intro: 'Money given through the Donate page. Payouts and refunds are in the Stripe dashboard.',
      items: [
        { label: 'Raised this year', desc: `£${donationTotals.raised.toLocaleString('en-GB')} from ${donationTotals.donors} ${donationTotals.donors === 1 ? 'donation' : 'donations'}`, href: '/admin/collections/donations' },
        { label: 'Monthly supporters', desc: `${donationTotals.monthlySupporters} giving every month`, href: '/admin/collections/donations?where[frequency][equals]=monthly' },
        { label: 'Donation settings', desc: 'Amounts, target, supporters wall', href: '/admin/globals/donation-settings' },
        { label: 'Download spreadsheet', desc: 'All donations as a CSV file', href: '/api/donations/export' },
      ],
    },
    {
      title: 'Membership',
      intro: 'People who have applied to join, and approved members.',
      items: [
        { label: 'Applications', desc: `${apps} received in total`, href: '/admin/collections/membership-applications', n: newApps || undefined },
        { label: 'Members', desc: `${members} approved members`, href: '/admin/collections/members' },
        { label: 'Membership types', desc: `${tiers} types, e.g. free and paid`, href: '/admin/collections/membership-tiers' },
      ],
    },
    {
      title: 'Website content',
      intro: 'News stories, information pages and images.',
      items: [
        { label: 'News', desc: `${posts} stories`, href: '/admin/collections/posts' },
        { label: 'Pages', desc: `${pages} pages, e.g. About, Contact, Privacy`, href: '/admin/collections/pages' },
        { label: 'Image library', desc: `${media} images and posters`, href: '/admin/collections/media' },
      ],
    },
    {
      title: 'Lists & categories',
      intro: 'The options people choose from, e.g. event types.',
      items: [
        { label: 'Event categories', desc: 'Music, Arts, Theatre…', href: '/admin/collections/event-categories' },
        { label: 'Venue types', desc: 'Theatre, Pub, Hall…', href: '/admin/collections/venue-types' },
        { label: 'Facilities', desc: 'Stage, PA, Piano…', href: '/admin/collections/facilities' },
        { label: 'Accessibility features', desc: 'Step-free access, hearing loop…', href: '/admin/collections/accessibility-features' },
        { label: 'Organisation types', desc: 'Choir, Theatre company…', href: '/admin/collections/organisation-types' },
        { label: 'News categories', desc: 'Interviews, Announcements…', href: '/admin/collections/news-categories' },
      ],
    },
    {
      title: 'Settings',
      intro: 'Contact details, menus and who can log in here.',
      items: [
        { label: 'Site settings', desc: 'Contact details, social links, notification emails', href: '/admin/globals/site-settings', adminOnly: true },
        { label: 'Menus', desc: 'Links in the website header and footer', href: '/admin/globals/navigation' },
        { label: 'Staff accounts', desc: 'People who can log in to this admin area', href: '/admin/collections/users', adminOnly: true },
      ],
    },
  ]

  return (
    <Gutter className="bam-dash">
      <header className="bam-dash__hello">
        <div>
          <h1>{greeting()}{user?.name ? `, ${String(user.name).split(' ')[0]}` : ''}</h1>
          <p>This is where you manage the Bognor Arts &amp; Music website. Choose what you&apos;d like to do below.</p>
        </div>
        <a className="bam-dash__site" href="/" target="_blank" rel="noopener noreferrer">
          <Icon d={ICONS.globe} /> View the website<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </header>

      <section aria-labelledby="bam-todo" className="bam-dash__block">
        <h2 id="bam-todo">Needs your attention</h2>
        {todo.length ? (
          <ul className="bam-todo">
            {todo.map((t) => (
              <li key={t.href}>
                <span className="bam-todo__n">{t.n}</span>
                <span className="bam-todo__text">{t.n === 1 ? t.one : t.many}</span>
                <a className="bam-btn bam-btn--primary" href={t.href}>{t.cta}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bam-allclear">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            You&apos;re all caught up. Nothing is waiting for review.
          </p>
        )}
      </section>

      <section aria-labelledby="bam-actions" className="bam-dash__block">
        <h2 id="bam-actions">What would you like to do?</h2>
        <ul className="bam-actions">
          {actions.map((a) => (
            <li key={a.href}>
              <a href={a.href}>
                <span className="bam-actions__icon"><Icon d={a.icon} /></span>
                <strong>{a.label}</strong>
                <span>{a.desc}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bam-manage" className="bam-dash__block">
        <h2 id="bam-manage">Manage the website</h2>
        <div className="bam-sections">
          {sections.map((s) => {
            const items = s.items.filter((i) => !i.adminOnly || isAdmin)
            if (!items.length) return null
            return (
              <div key={s.title} className="bam-section">
                <h3>{s.title}</h3>
                <p className="bam-section__intro">{s.intro}</p>
                <ul>
                  {items.map((i) => (
                    <li key={i.href}>
                      <a href={i.href}>
                        <span>
                          <strong>{i.label}</strong>
                          <small>{i.desc}</small>
                        </span>
                        {i.n ? <span className="bam-badge" aria-label={`${i.n} need attention`}>{i.n}</span> : <span aria-hidden="true" className="bam-chev">›</span>}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="bam-help" className="bam-dash__block bam-help">
        <span className="bam-actions__icon"><Icon d={ICONS.help} /></span>
        <div>
          <h2 id="bam-help">Need a hand?</h2>
          <p>
            Every page in here has short hints under each box explaining what to fill in. Nothing you save as a <strong>draft</strong> appears
            on the website until you press <strong>Publish</strong>. Stuck? Contact your website administrator.
          </p>
        </div>
      </section>

      {isAdmin && <VenueImport />}
      {isAdmin && <SampleContent />}
    </Gutter>
  )
}
