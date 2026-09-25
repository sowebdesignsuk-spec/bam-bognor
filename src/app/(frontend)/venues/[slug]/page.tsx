import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero, type Chip } from '@/components/DetailHero'
import { ListingStatus } from '@/components/listings/ListingStatus'
import { PhotoCredit } from '@/components/PhotoCredit'
import { EventCard } from '@/components/EventCard'
import { Icon } from '@/components/Icons'
import { WaveUnderline } from '@/components/Wave'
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
  const events = await getUpcomingEvents({ venueId: v.id, limit: 8 })
  const list = (xs?: unknown[] | null) => (xs ?? []).map(relName).filter(Boolean) as string[]
  const types = list(v.venueType)
  const facilities = list(v.facilities)
  const access = list(v.accessibilityFeatures)
  const img = mediaUrl(v.images?.[0], 'card') ?? mediaUrl(v.images?.[0])
  const gallery = (v.images ?? []).slice(1).map((m) => ({ url: mediaUrl(m, 'card'), alt: typeof m === 'object' ? m.alt : '', media: m })).filter((g) => g.url)

  const chips: Chip[] = []
  if (v.area) chips.push({ icon: 'pin', text: v.area })
  if (v.capacity) chips.push({ icon: 'people', text: `Up to ${v.capacity} people` })
  if (access.includes('Step-free access')) chips.push({ icon: 'access', text: 'Step-free access' })
  chips.push({ icon: 'calendar', text: events.length ? `${events.length} upcoming event${events.length === 1 ? '' : 's'}` : 'No events listed yet' })

  return (
    <article>
      <DetailHero
        back={{ href: '/venues', label: 'All venues' }}
        eyebrow={types}
        title={v.name}
        intro={formatAddress(v)}
        chips={chips}
        image={img}
        imageAlt={typeof v.images?.[0] === 'object' ? v.images?.[0]?.alt ?? '' : ''}
        imageMedia={v.images?.[0]}
        actions={
          <>
            <a className="button" href={directionsUrl(v)} target="_blank" rel="noopener noreferrer">
              <Icon name="pin" size={18} /> Get directions<span className="visually-hidden"> (opens Google Maps in a new tab)</span>
            </a>
            {events.length > 0 && (
              <a className="button button--ghost" href="#venue-events">
                <Icon name="calendar" size={18} /> What&apos;s on here
              </a>
            )}
          </>
        }
      />

      <ListingStatus type="venue" listing={v} />
      <div className="dbody">
        <div className="dbody__main prose">
          <h2 className="dbody__heading">About the venue<WaveUnderline className="underline" /></h2>
          {v.description ? <RichText data={v.description as any} /> : <p>More information about this venue is coming soon.</p>}

          {(facilities.length > 0 || v.performanceFacilities) && (
            <>
              <h3>Facilities</h3>
              {facilities.length > 0 && (
                <ul className="pills">
                  {facilities.map((f) => (
                    <li key={f}><Icon name="check" size={16} /> {f}</li>
                  ))}
                </ul>
              )}
              {v.performanceFacilities && <p>{v.performanceFacilities}</p>}
            </>
          )}

          <div className="callout">
            <h3><Icon name="access" /> Accessibility</h3>
            {access.length > 0 && (
              <ul className="pills pills--access">
                {access.map((a) => (
                  <li key={a}><Icon name="check" size={16} /> {a}</li>
                ))}
              </ul>
            )}
            <p>{v.accessibilityNotes || 'Please contact the venue to check accessibility before your visit.'}</p>
          </div>

          {(v.parking || v.publicTransport) && (
            <>
              <h3>Getting there</h3>
              <div className="twocol">
                {v.parking && (
                  <div className="minicard">
                    <strong><Icon name="car" /> Parking</strong>
                    <p>{v.parking}</p>
                  </div>
                )}
                {v.publicTransport && (
                  <div className="minicard">
                    <strong><Icon name="bus" /> Public transport</strong>
                    <p>{v.publicTransport}</p>
                  </div>
                )}
              </div>
            </>
          )}

          {gallery.length > 0 && (
            <div className="gallery">
              {gallery.map((g, i) => (
                <figure key={i} className="gallery__item">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.url!} alt={g.alt ?? ''} loading="lazy" />
                  <PhotoCredit media={g.media} />
                </figure>
              ))}
            </div>
          )}
        </div>

        <div className="listing-side">
        <aside className="infocard" aria-label="Venue details">
          <h2 className="infocard__title">Venue details</h2>
          <dl className="infolist">
            <div>
              <dt><Icon name="pin" /> Address</dt>
              <dd>{formatAddress(v)}</dd>
            </div>
            {v.capacity ? (
              <div>
                <dt><Icon name="people" /> Capacity</dt>
                <dd>{v.capacity}</dd>
              </div>
            ) : null}
            {types.length > 0 && (
              <div>
                <dt><Icon name="building" /> Type of venue</dt>
                <dd>{types.join(', ')}</dd>
              </div>
            )}
            {(v.contact?.name || v.contact?.email || v.contact?.phone) && (
              <div>
                <dt><Icon name="user" /> Contact</dt>
                <dd>
                  {v.contact?.name && <>{v.contact.name}<br /></>}
                  {v.contact?.email && <><a href={`mailto:${v.contact.email}`}>{v.contact.email}</a><br /></>}
                  {v.contact?.phone && <a href={`tel:${v.contact.phone.replace(/\s/g, '')}`}>{v.contact.phone}</a>}
                </dd>
              </div>
            )}
            {v.website && (
              <div>
                <dt><Icon name="globe" /> Website</dt>
                <dd><a href={v.website}>{v.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></dd>
              </div>
            )}
          </dl>
          {v.socials?.length ? (
            <ul className="social-pills">
              {v.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}
            </ul>
          ) : null}
          <div className="infocard__actions">
            <a className="button" href={directionsUrl(v)} target="_blank" rel="noopener noreferrer">
              <Icon name="pin" size={18} /> Get directions<span className="visually-hidden"> (opens Google Maps in a new tab)</span>
            </a>
          </div>
        </aside>
        <ListingStatus type="venue" listing={v} position="side" />
        </div>
      </div>

      <section className="section" aria-labelledby="venue-events-title" id="venue-events">
        <div className="section__head">
          <h2 id="venue-events-title">What&apos;s on at {v.name}<WaveUnderline className="underline" /></h2>
          <Link href="/whats-on">All events</Link>
        </div>
        {events.length ? (
          <div className="grid grid--4">{events.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div>
        ) : (
          <p className="empty">No upcoming events are listed here yet.</p>
        )}
      </section>
    </article>
  )
}
