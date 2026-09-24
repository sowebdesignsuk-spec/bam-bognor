import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { EventCard } from '@/components/EventCard'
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
  const events = await getUpcomingEvents({ organisationId: o.id, limit: 12 })
  const logo = mediaUrl(o.logo, 'card')

  return (
    <article>
      <p><Link href="/organisations">← All organisations</Link></p>
      <h1>{o.name}</h1>
      <div className="detail">
        <div>
          {o.shortDescription && <p className="lede">{o.shortDescription}</p>}
          {o.about && <RichText data={o.about as any} />}
          {o.activities && (<><h2>Activities</h2><p>{o.activities}</p></>)}
        </div>
        <aside className="facts" aria-label="Organisation details">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo && <img src={logo} alt={`${o.name} logo`} style={{ maxHeight: 120, objectFit: 'contain' }} />}
          <dl>
            {(o.organisationType ?? []).length > 0 && (<><dt>Type</dt><dd>{(o.organisationType ?? []).map(relName).filter(Boolean).join(', ')}</dd></>)}
            {o.contact?.email && (<><dt>Email</dt><dd><a href={`mailto:${o.contact.email}`}>{o.contact.email}</a></dd></>)}
            {o.contact?.phone && (<><dt>Phone</dt><dd>{o.contact.phone}</dd></>)}
            {o.website && (<><dt>Website</dt><dd><a href={o.website}>{o.website.replace(/^https?:\/\//, '')}</a></dd></>)}
          </dl>
          {o.socials?.length ? <ul className="inline-list">{o.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}</ul> : null}
        </aside>
      </div>
      <section className="section" aria-labelledby="org-events">
        <h2 id="org-events">Upcoming BAM events</h2>
        {events.length ? <div className="grid">{events.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div> : <p className="empty">No upcoming events listed.</p>}
      </section>
    </article>
  )
}
