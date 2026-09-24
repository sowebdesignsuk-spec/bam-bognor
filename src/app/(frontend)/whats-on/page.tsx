import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { EventCard } from '@/components/EventCard'
import { Icon } from '@/components/Icons'
import { getPayloadClient, getUpcomingEvents } from '@/lib/site'

export const metadata: Metadata = { title: "What's On", description: 'Upcoming arts, music, heritage and community events in Bognor Regis.' }
export const dynamic = 'force-dynamic' // filters come from the query string

type SP = Promise<{ q?: string; category?: string; from?: string; to?: string }>

const iso = (d: Date) => d.toISOString().slice(0, 10)
function quickRanges() {
  const now = new Date()
  const day = now.getDay() // 0 Sun … 6 Sat
  const fri = new Date(now); fri.setDate(now.getDate() + ((5 - day + 7) % 7))
  const sun = new Date(fri); sun.setDate(fri.getDate() + 2)
  const weekendFrom = day === 6 || day === 0 ? now : fri
  const in7 = new Date(now); in7.setDate(now.getDate() + 7)
  const in30 = new Date(now); in30.setDate(now.getDate() + 30)
  return [
    { label: 'Today', from: iso(now), to: iso(now) },
    { label: 'This weekend', from: iso(weekendFrom), to: iso(day === 0 ? now : sun) },
    { label: 'Next 7 days', from: iso(now), to: iso(in7) },
    { label: 'Next 30 days', from: iso(now), to: iso(in30) },
  ]
}

export default async function WhatsOnPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [events, categories] = await Promise.all([
    getUpcomingEvents({ q: sp.q, category: sp.category, from: sp.from, to: sp.to }),
    payload.find({ collection: 'event-categories', sort: 'name', limit: 50, depth: 0 }),
  ])
  const filtered = Boolean(sp.q || sp.category || sp.from || sp.to)
  const qs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ q: sp.q, category: sp.category, from: sp.from, to: sp.to, ...extra })) if (v) p.set(k, v)
    const s = p.toString()
    return s ? `/whats-on?${s}` : '/whats-on'
  }

  return (
    <>
      <DetailHero
        tagline="there's always something on"
        title="What's On"
        intro="Gigs, shows, exhibitions, talks and community events across Bognor Regis. Find something to do this week."
        image="/brand/explore/whats-on.jpg"
      >
        <form className="filters filters--hero" role="search" aria-label="Filter events">
          <label>Keyword<input name="q" type="search" defaultValue={sp.q} placeholder="e.g. jazz, open mic" /></label>
          <label>
            Category
            <select name="category" defaultValue={sp.category ?? ''}>
              <option value="">All categories</option>
              {categories.docs.map((c) => <option key={c.id} value={c.slug ?? ''}>{c.name}</option>)}
            </select>
          </label>
          <label>From<input name="from" type="date" defaultValue={sp.from} /></label>
          <label>To<input name="to" type="date" defaultValue={sp.to} /></label>
          <button type="submit"><Icon name="calendar" size={18} /> Show events</button>
        </form>
      </DetailHero>

      <nav className="quickfilters" aria-label="Quick filters">
        <ul>
          <li><Link href="/whats-on" aria-current={!filtered ? 'page' : undefined}>Everything</Link></li>
          {categories.docs.map((c) => (
            <li key={c.id}>
              <Link href={qs({ category: c.slug ?? '' })} aria-current={sp.category === c.slug ? 'page' : undefined}>{c.name}</Link>
            </li>
          ))}
        </ul>
        <ul>
          {quickRanges().map((r) => (
            <li key={r.label}>
              <Link href={qs({ from: r.from, to: r.to })} aria-current={sp.from === r.from && sp.to === r.to ? 'page' : undefined}>
                <Icon name="calendar" size={16} /> {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="results-bar">
        <p aria-live="polite"><strong>{events.length}</strong> {events.length === 1 ? 'event' : 'events'} {filtered ? 'match your search' : 'coming up'}</p>
        {filtered && <Link href="/whats-on" className="results-bar__clear">Clear filters</Link>}
      </div>
      {events.length ? (
        <div className="grid grid--4">{events.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div>
      ) : (
        <div className="empty empty--big">
          <h2>Nothing matches just yet</h2>
          <p>Try a different date or category, or <Link href="/whats-on">see everything that&apos;s on</Link>.</p>
        </div>
      )}
      <aside className="cta-band">
        <div>
          <h2>Running an event in Bognor?</h2>
          <p>BAM members can add their events to What&apos;s On for free.</p>
        </div>
        <div className="cta-row">
          <Link className="button" href="/membership">Become a member</Link>
          <Link className="button button--ghost" href="/members">Submit an event</Link>
        </div>
      </aside>
    </>
  )
}
