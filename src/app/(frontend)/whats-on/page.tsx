import type { Metadata } from 'next'
import React from 'react'
import { EventCard } from '@/components/EventCard'
import { getPayloadClient, getUpcomingEvents } from '@/lib/site'

export const metadata: Metadata = { title: "What's On", description: 'Upcoming arts, music, heritage and community events in Bognor Regis.' }
export const dynamic = 'force-dynamic' // filters come from the query string

type SP = Promise<{ q?: string; category?: string; from?: string; to?: string }>

export default async function WhatsOnPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [events, categories] = await Promise.all([
    getUpcomingEvents({ q: sp.q, category: sp.category, from: sp.from, to: sp.to }),
    payload.find({ collection: 'event-categories', sort: 'name', limit: 50, depth: 0 }),
  ])
  const filtered = Boolean(sp.q || sp.category || sp.from || sp.to)

  return (
    <>
      <h1>What&apos;s On</h1>
      <form className="filters" role="search" aria-label="Filter events">
        <label>Keyword<input name="q" type="search" defaultValue={sp.q} /></label>
        <label>
          Category
          <select name="category" defaultValue={sp.category ?? ''}>
            <option value="">All categories</option>
            {categories.docs.map((c) => <option key={c.id} value={c.slug ?? ''}>{c.name}</option>)}
          </select>
        </label>
        <label>From<input name="from" type="date" defaultValue={sp.from} /></label>
        <label>To<input name="to" type="date" defaultValue={sp.to} /></label>
        <button type="submit">Show events</button>
        {filtered && <a href="/whats-on">Clear filters</a>}
      </form>

      <p aria-live="polite">{events.length} {events.length === 1 ? 'event' : 'events'} found</p>
      {events.length ? (
        <div className="grid">{events.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div>
      ) : (
        <p className="empty">No events match those filters. Try widening the dates or clearing the category.</p>
      )}
    </>
  )
}
