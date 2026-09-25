import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero, type Chip } from '@/components/DetailHero'
import { ListingStatus } from '@/components/listings/ListingStatus'
import { EventCard } from '@/components/EventCard'
import { Icon } from '@/components/Icons'
import { WaveUnderline } from '@/components/Wave'
import { getPayloadClient, getUpcomingEvents, mediaUrl, relName } from '@/lib/site'

export const revalidate = 300

async function getOrg(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'organisations', where: { slug: { equals: slug } }, depth: 1, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const o = await getOrg((await params).slug)
  return o ? { title: o.meta?.title || o.name, description: o.meta?.description || o.shortDescription || undefined } : {}
}

export default async function OrganisationPage({ params }: { params: Promise<{ slug: string }> }) {
  const o = await getOrg((await params).slug)
  if (!o) notFound()
  const events = await getUpcomingEvents({ organisationId: o.id, limit: 8 })
  const types = (o.organisationType ?? []).map(relName).filter(Boolean) as string[]
  const logo = mediaUrl(o.logo, 'card')
  const chips: Chip[] = [{ icon: 'calendar', text: events.length ? `${events.length} upcoming event${events.length === 1 ? '' : 's'}` : 'No events listed yet' }]
  if (o.website) chips.push({ icon: 'globe', text: o.website.replace(/^https?:\/\//, '').replace(/\/$/, '') })

  return (
    <article>
      <DetailHero
        back={{ href: '/organisations', label: 'All organisations' }}
        eyebrow={types}
        title={o.name}
        intro={o.shortDescription}
        chips={chips}
        image={logo}
        imageAlt={`${o.name} logo`}
        actions={
          events.length > 0 ? (
            <a className="button" href="#org-events"><Icon name="calendar" size={18} /> See their events</a>
          ) : undefined
        }
      />
      <ListingStatus type="organisation" listing={o} />
      <div className="dbody">
        <div className="dbody__main prose">
          <h2 className="dbody__heading">About {o.name}<WaveUnderline className="underline" /></h2>
          {o.about ? <RichText data={o.about as any} /> : <p>{o.shortDescription}</p>}
          {o.activities && (
            <div className="callout">
              <h3><Icon name="music" /> What they do</h3>
              <p>{o.activities}</p>
            </div>
          )}
          {(o.gallery ?? []).length > 0 && (
            <div className="gallery">
              {(o.gallery ?? []).map((g: any) =>
                mediaUrl(g, 'card') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={g.id ?? g} src={mediaUrl(g, 'card')!} alt={g.alt ?? ''} loading="lazy" />
                ) : null,
              )}
            </div>
          )}
        </div>
        <div className="listing-side">
        <aside className="infocard" aria-label="Contact details">
          <h2 className="infocard__title">Get in touch</h2>
          <dl className="infolist">
            {o.contact?.name && (<div><dt><Icon name="user" /> Contact</dt><dd>{o.contact.name}</dd></div>)}
            {o.contact?.email && (<div><dt><Icon name="mail" /> Email</dt><dd><a href={`mailto:${o.contact.email}`}>{o.contact.email}</a></dd></div>)}
            {o.contact?.phone && (<div><dt><Icon name="phone" /> Phone</dt><dd><a href={`tel:${o.contact.phone.replace(/\s/g, '')}`}>{o.contact.phone}</a></dd></div>)}
            {o.website && (<div><dt><Icon name="globe" /> Website</dt><dd><a href={o.website}>{o.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></dd></div>)}
            {!o.contact?.email && !o.contact?.phone && !o.website && <p>Contact details coming soon.</p>}
          </dl>
          {o.socials?.length ? (
            <ul className="social-pills">{o.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}</ul>
          ) : null}
        </aside>
        <ListingStatus type="organisation" listing={o} position="side" />
        </div>
      </div>
      <section className="section" aria-labelledby="org-events-title" id="org-events">
        <div className="section__head">
          <h2 id="org-events-title">Upcoming events<WaveUnderline className="underline" /></h2>
          <Link href="/whats-on">All events</Link>
        </div>
        {events.length ? (
          <div className="grid grid--4">{events.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div>
        ) : (
          <p className="empty">No upcoming events are listed yet.</p>
        )}
      </section>
    </article>
  )
}
