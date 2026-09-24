import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { EventCard } from '@/components/EventCard'
import { directionsUrl, formatAddress, getPayloadClient, getUpcomingEvents, mediaUrl, relName } from '@/lib/site'

export const revalidate = 300

async function getVenue(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'venues', where: { slug: { equals: slug } }, depth: 1, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const v = await getVenue((await params).slug)
  return v ? { title: v.meta?.title || v.name, description: v.meta?.description || undefined } : {}
}

export default async function VenuePage({ params }: { params: Promise<{ slug: string }> }) {
  const v = await getVenue((await params).slug)
  if (!v) notFound()
  const events = await getUpcomingEvents({ venueId: v.id, limit: 12 })
  const img = mediaUrl(v.images?.[0], 'hero')
  const list = (xs?: unknown[] | null) => (xs ?? []).map(relName).filter(Boolean) as string[]

  return (
    <article>
      <p><Link href="/venues">← All venues</Link></p>
      <h1>{v.name}</h1>
      <div className="detail">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img && <img src={img} alt={typeof v.images?.[0] === 'object' ? v.images[0].alt : ''} style={{ borderRadius: 10 }} />}
          {v.description && <RichText data={v.description as any} />}
          {list(v.facilities).length > 0 && (<><h2>Facilities</h2><ul className="tags">{list(v.facilities).map((f) => <li key={f}>{f}</li>)}</ul></>)}
          {v.performanceFacilities && <p>{v.performanceFacilities}</p>}
          <h2>Accessibility</h2>
          {list(v.accessibilityFeatures).length > 0 && <ul className="tags">{list(v.accessibilityFeatures).map((f) => <li key={f}>{f}</li>)}</ul>}
          <p>{v.accessibilityNotes || 'Please contact the venue for accessibility information.'}</p>
          {v.parking && (<><h2>Parking</h2><p>{v.parking}</p></>)}
          {v.publicTransport && (<><h2>Public transport</h2><p>{v.publicTransport}</p></>)}
        </div>
        <aside className="facts" aria-label="Venue details">
          <dl>
            <dt>Address</dt>
            <dd>{formatAddress(v)}<br /><a href={directionsUrl(v)} target="_blank" rel="noopener noreferrer">Get directions<span className="visually-hidden"> (opens Google Maps in a new tab)</span></a></dd>
            {v.capacity ? (<><dt>Capacity</dt><dd>{v.capacity}</dd></>) : null}
            {list(v.venueType).length > 0 && (<><dt>Type</dt><dd>{list(v.venueType).join(', ')}</dd></>)}
            {(v.contact?.name || v.contact?.email || v.contact?.phone) && (
              <><dt>Contact</dt><dd>{v.contact?.name}{v.contact?.email && <><br /><a href={`mailto:${v.contact.email}`}>{v.contact.email}</a></>}{v.contact?.phone && <><br />{v.contact.phone}</>}</dd></>
            )}
            {v.website && (<><dt>Website</dt><dd><a href={v.website}>{v.website.replace(/^https?:\/\//, '')}</a></dd></>)}
          </dl>
          {v.socials?.length ? <ul className="inline-list">{v.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}</ul> : null}
        </aside>
      </div>
      <section className="section" aria-labelledby="venue-events">
        <h2 id="venue-events">Upcoming events at {v.name}</h2>
        {events.length ? <div className="grid">{events.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div> : <p className="empty">No upcoming events listed.</p>}
      </section>
    </article>
  )
}
