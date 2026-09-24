import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import type { Event, Venue } from '@/payload-types'
import { describeRecurrence } from '@/lib/recurrence'
import { directionsUrl, formatAddress, formatDate, formatTime, getPayloadClient, mediaUrl, nextOccurrence, relName } from '@/lib/site'

export const revalidate = 300

async function getEvent(slug: string): Promise<Event | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'events', where: { slug: { equals: slug } }, depth: 2, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const ev = await getEvent((await params).slug)
  if (!ev) return {}
  const og = mediaUrl(ev.meta?.image ?? ev.poster, 'og')
  return {
    title: ev.meta?.title || ev.title,
    description: ev.meta?.description || ev.summary || undefined,
    openGraph: og ? { images: [og] } : undefined,
  }
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const ev = await getEvent((await params).slug)
  if (!ev) notFound()

  const venue = ev.venue && typeof ev.venue === 'object' ? (ev.venue as Venue) : null
  const next = nextOccurrence(ev) ?? new Date(ev.startDateTime)
  const end = ev.endDateTime ? new Date(new Date(ev.endDateTime).getTime() - new Date(ev.startDateTime).getTime() + next.getTime()) : null
  const repeats = describeRecurrence(new Date(ev.startDateTime), ev.recurrence as any)
  const poster = mediaUrl(ev.poster, 'poster')
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title)}&dates=${toGCal(next)}/${toGCal(end ?? next)}${venue ? `&location=${encodeURIComponent(`${venue.name}, ${formatAddress(venue)}`)}` : ''}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: ev.title,
    startDate: next.toISOString(),
    endDate: end?.toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    description: ev.summary ?? undefined,
    image: poster ? [poster] : undefined,
    location: venue
      ? { '@type': 'Place', name: venue.name, address: { '@type': 'PostalAddress', streetAddress: venue.address?.line1, addressLocality: venue.address?.town, postalCode: venue.address?.postcode, addressCountry: 'GB' } }
      : undefined,
    organizer: relName(ev.organisation) ? { '@type': 'Organization', name: relName(ev.organisation) } : undefined,
    offers: ev.bookingUrl ? { '@type': 'Offer', url: ev.bookingUrl, price: ev.price?.isFree ? 0 : undefined, priceCurrency: 'GBP' } : undefined,
    isAccessibleForFree: ev.price?.isFree || undefined,
  }

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <p><Link href="/whats-on">← All events</Link></p>
      <h1>{ev.title}</h1>
      {ev.summary && <p className="lede">{ev.summary}</p>}
      <div className="detail">
        <div>
          {poster && (
            // Poster is decorative here: its information is repeated in the description (accessibility requirement).
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt={typeof ev.poster === 'object' ? ev.poster?.alt ?? '' : ''} style={{ borderRadius: 10, marginBottom: 16 }} />
          )}
          <RichText data={ev.description as any} />
          {ev.accessibilityInfo && (<><h2>Accessibility</h2><p>{ev.accessibilityInfo}</p></>)}
          {ev.otherInfo && (<><h2>Other information</h2><p>{ev.otherInfo}</p></>)}
        </div>
        <aside className="facts" aria-label="Event details">
          <dl>
            <dt>When</dt>
            <dd>
              <time dateTime={next.toISOString()}>{formatDate(next)}, {formatTime(next)}</time>
              {end && <> to {formatTime(end)}</>}
              {repeats && <><br />Repeats {repeats}</>}
            </dd>
            {venue && (
              <>
                <dt>Where</dt>
                <dd>
                  <Link href={`/venues/${venue.slug}`}>{venue.name}</Link><br />
                  {formatAddress(venue)}<br />
                  <a href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer">Get directions<span className="visually-hidden"> (opens Google Maps in a new tab)</span></a>
                </dd>
              </>
            )}
            <dt>Price</dt>
            <dd>{ev.price?.isFree ? 'Free' : ev.price?.priceText || 'See booking details'}</dd>
            {ev.ageGroup && (<><dt>Suitable for</dt><dd>{ageLabel[ev.ageGroup]}</dd></>)}
            {relName(ev.organisation) && typeof ev.organisation === 'object' && (
              <><dt>Organised by</dt><dd><Link href={`/organisations/${ev.organisation!.slug}`}>{relName(ev.organisation)}</Link></dd></>
            )}
            {ev.bookingContact && (<><dt>Booking / contact</dt><dd>{ev.bookingContact}</dd></>)}
          </dl>
          {ev.bookingUrl && <p><a className="button" href={ev.bookingUrl} target="_blank" rel="noopener noreferrer">Book / more info<span className="visually-hidden"> (opens in a new tab)</span></a></p>}
          <p>
            <a href={`/whats-on/${ev.slug}/ics`}>Add to calendar (.ics)</a><br />
            <a href={gcal} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>
          </p>
        </aside>
      </div>
    </article>
  )
}

const ageLabel: Record<string, string> = { all: 'All ages', family: 'Families and children', '12': 'Ages 12+', '16': 'Ages 16+', '18': 'Over 18s only' }
const toGCal = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
