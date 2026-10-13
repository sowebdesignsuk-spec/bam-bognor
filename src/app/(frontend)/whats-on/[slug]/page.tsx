import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero, type Chip } from '@/components/DetailHero'
import { EventCard } from '@/components/EventCard'
import { Icon } from '@/components/Icons'
import { WaveUnderline } from '@/components/Wave'
import type { Event, Organisation, Venue } from '@/payload-types'
import { describeRecurrence } from '@/lib/recurrence'
import { directionsUrl, formatAddress, formatDate, formatTime, getPayloadClient, getUpcomingEvents, mediaUrl, nextOccurrence, relName } from '@/lib/site'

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

const ageLabel: Record<string, string> = { all: 'All ages', family: 'Families & children', '12': 'Ages 12+', '16': 'Ages 16+', '18': 'Over 18s only' }
const toGCal = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const ev = await getEvent((await params).slug)
  if (!ev) notFound()

  const venue = ev.venue && typeof ev.venue === 'object' ? (ev.venue as Venue) : null
  const org = ev.organisation && typeof ev.organisation === 'object' ? (ev.organisation as Organisation) : null
  const next = nextOccurrence(ev) ?? new Date(ev.startDateTime)
  const end = ev.endDateTime ? new Date(new Date(ev.endDateTime).getTime() - new Date(ev.startDateTime).getTime() + next.getTime()) : null
  const repeats = describeRecurrence(new Date(ev.startDateTime), ev.recurrence as any)
  const poster = mediaUrl(ev.poster, 'poster')
  const cats = (ev.categories ?? []).map(relName).filter(Boolean) as string[]
  const price = ev.price?.isFree ? 'Free' : ev.price?.priceText || null
  const isPast = ev.listUntil ? new Date(ev.listUntil) < new Date() : false
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title)}&dates=${toGCal(next)}/${toGCal(end ?? next)}${venue ? `&location=${encodeURIComponent(`${venue.name}, ${formatAddress(venue)}`)}` : ''}`

  // "You might also like": same category first, topped up with other upcoming events.
  const firstCat = (ev.categories ?? []).find((c) => typeof c === 'object') as any
  const [sameCat, anyUpcoming] = await Promise.all([
    firstCat?.slug ? getUpcomingEvents({ category: firstCat.slug, limit: 8 }) : Promise.resolve([]),
    getUpcomingEvents({ limit: 8 }),
  ])
  const related = [...sameCat, ...anyUpcoming]
    .filter((x, i, arr) => x.ev.id !== ev.id && arr.findIndex((y) => y.ev.id === x.ev.id) === i)
    .slice(0, 4)

  const chips: Chip[] = [
    { icon: 'calendar', text: <time dateTime={next.toISOString()}>{formatDate(next)}</time> },
    { icon: 'clock', text: <>{formatTime(next)}{end && ` – ${formatTime(end)}`}</> },
  ]
  if (venue) chips.push({ icon: 'pin', text: venue.name })
  if (price) chips.push({ icon: 'ticket', text: price })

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
    organizer: org ? { '@type': 'Organization', name: org.name } : undefined,
    offers: ev.bookingUrl ? { '@type': 'Offer', url: ev.bookingUrl, price: ev.price?.isFree ? 0 : undefined, priceCurrency: 'GBP' } : undefined,
    isAccessibleForFree: ev.price?.isFree || undefined,
  }

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <DetailHero
        back={{ href: '/whats-on', label: "All events" }}
        eyebrow={cats}
        title={ev.title}
        intro={ev.summary}
        chips={chips}
        image={poster}
        imageAlt={typeof ev.poster === 'object' ? ev.poster?.alt ?? '' : ''}
        actions={
          <>
            {ev.bookingUrl && (
              <a className="button" href={ev.bookingUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="ticket" size={18} /> Book / more info<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            )}
            <a className="button button--ghost" href={`/whats-on/${ev.slug}/ics`}>
              <Icon name="calendar" size={18} /> Add to calendar
            </a>
          </>
        }
      />

      {isPast && <p className="notice">This event has finished.</p>}

      <div className="dbody">
        <div className="dbody__main prose">
          <h2 className="dbody__heading">About this event<WaveUnderline className="underline" /></h2>
          <RichText data={ev.description as any} />
          {ev.accessibilityInfo && (
            <div className="callout">
              <h3><Icon name="access" /> Accessibility</h3>
              <p>{ev.accessibilityInfo}</p>
            </div>
          )}
          {ev.otherInfo && (
            <>
              <h3>Good to know</h3>
              <p>{ev.otherInfo}</p>
            </>
          )}
        </div>

        <aside className="infocard" aria-label="Event details">
          <h2 className="infocard__title">Event details</h2>
          <dl className="infolist">
            <div>
              <dt><Icon name="calendar" /> When</dt>
              <dd>
                <time dateTime={next.toISOString()}>{formatDate(next)}</time>
                <br />
                {formatTime(next)}{end && ` – ${formatTime(end)}`}
                {repeats && <span className="infolist__note"><Icon name="repeat" size={16} /> {repeats}</span>}
              </dd>
            </div>
            {venue && (
              <div>
                <dt><Icon name="pin" /> Where</dt>
                <dd>
                  <Link href={`/venues/${venue.slug}`}>{venue.name}</Link>
                  <br />
                  {formatAddress(venue)}
                </dd>
              </div>
            )}
            <div>
              <dt><Icon name="ticket" /> Price</dt>
              <dd>{price || 'See booking details'}</dd>
            </div>
            {ev.ageGroup && (
              <div>
                <dt><Icon name="people" /> Suitable for</dt>
                <dd>{ageLabel[ev.ageGroup]}</dd>
              </div>
            )}
            {org && (
              <div>
                <dt><Icon name="star" /> Organised by</dt>
                <dd><Link href={`/organisations/${org.slug}`}>{org.name}</Link></dd>
              </div>
            )}
            {ev.bookingContact && (
              <div>
                <dt><Icon name="phone" /> Booking &amp; contact</dt>
                <dd>{ev.bookingContact}</dd>
              </div>
            )}
          </dl>
          <div className="infocard__actions">
            {ev.bookingUrl && (
              <a className="button" href={ev.bookingUrl} target="_blank" rel="noopener noreferrer">
                Book / more info<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            )}
            {venue && (
              <a className="button button--ghost" href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer">
                <Icon name="pin" size={18} /> Get directions<span className="visually-hidden"> (opens Google Maps in a new tab)</span>
              </a>
            )}
            {ev.facebookUrl && (
              <a className="infocard__link" href={ev.facebookUrl} target="_blank" rel="noopener noreferrer">
                See the Facebook event<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            )}
            <a className="infocard__link" href={gcal} target="_blank" rel="noopener noreferrer">
              Add to Google Calendar<span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="section" aria-labelledby="related">
          <div className="section__head">
            <h2 id="related">You might also like<WaveUnderline className="underline" /></h2>
            <Link href="/whats-on">See all events</Link>
          </div>
          <div className="grid grid--4">{related.map(({ ev: e, next: n }) => <EventCard key={e.id} ev={e} next={n} />)}</div>
        </section>
      )}
    </article>
  )
}
