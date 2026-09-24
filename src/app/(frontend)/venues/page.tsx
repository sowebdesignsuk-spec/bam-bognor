import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import type { Where } from 'payload'
import { capacityBands } from '@/collections/Venues'
import { getPayloadClient, mediaUrl, relName } from '@/lib/site'

export const metadata: Metadata = { title: 'Venue directory', description: 'Venues for arts, music and community events in Bognor Regis.' }
export const dynamic = 'force-dynamic'

type SP = Promise<{ q?: string; type?: string; capacity?: string; access?: string | string[]; facility?: string | string[]; area?: string }>
const arr = (v?: string | string[]) => (Array.isArray(v) ? v : v ? [v] : [])

export default async function VenuesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const payload = await getPayloadClient()

  const and: Where[] = []
  if (sp.q) and.push({ or: [{ name: { like: sp.q } }, { area: { like: sp.q } }] })
  if (sp.type) and.push({ 'venueType.slug': { equals: sp.type } })
  if (sp.capacity) and.push({ capacityBand: { equals: sp.capacity } })
  if (sp.area) and.push({ area: { equals: sp.area } })
  // Must have ALL selected accessibility features / facilities.
  for (const a of arr(sp.access)) and.push({ 'accessibilityFeatures.slug': { equals: a } })
  for (const f of arr(sp.facility)) and.push({ 'facilities.slug': { equals: f } })

  const [venues, types, access, facilities] = await Promise.all([
    payload.find({ collection: 'venues', where: and.length ? { and } : undefined, sort: 'name', limit: 200, depth: 1, overrideAccess: false }),
    payload.find({ collection: 'venue-types', sort: 'name', limit: 50, depth: 0 }),
    payload.find({ collection: 'accessibility-features', sort: 'name', limit: 50, depth: 0 }),
    payload.find({ collection: 'facilities', sort: 'name', limit: 50, depth: 0 }),
  ])
  const areas = [...new Set(venues.docs.map((v) => v.area).filter(Boolean))] as string[]

  return (
    <>
      <h1>Venue directory</h1>
      <form className="filters" role="search" aria-label="Filter venues">
        <label>Name or area<input name="q" type="search" defaultValue={sp.q} /></label>
        <label>
          Type of venue
          <select name="type" defaultValue={sp.type ?? ''}>
            <option value="">Any</option>
            {types.docs.map((t) => <option key={t.id} value={t.slug ?? ''}>{t.name}</option>)}
          </select>
        </label>
        <label>
          Capacity
          <select name="capacity" defaultValue={sp.capacity ?? ''}>
            <option value="">Any</option>
            {capacityBands.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
        </label>
        {areas.length > 0 && (
          <label>
            Area
            <select name="area" defaultValue={sp.area ?? ''}>
              <option value="">Anywhere</option>
              {areas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        )}
        {access.docs.length > 0 && (
          <fieldset>
            <legend><strong>Accessibility</strong></legend>
            {access.docs.map((a) => (
              <label key={a.id} style={{ flexDirection: 'row', fontWeight: 400 }}>
                <input type="checkbox" name="access" value={a.slug ?? ''} defaultChecked={arr(sp.access).includes(a.slug ?? '')} /> {a.name}
              </label>
            ))}
          </fieldset>
        )}
        {facilities.docs.length > 0 && (
          <fieldset>
            <legend><strong>Facilities</strong></legend>
            {facilities.docs.map((f) => (
              <label key={f.id} style={{ flexDirection: 'row', fontWeight: 400 }}>
                <input type="checkbox" name="facility" value={f.slug ?? ''} defaultChecked={arr(sp.facility).includes(f.slug ?? '')} /> {f.name}
              </label>
            ))}
          </fieldset>
        )}
        <button type="submit">Show venues</button>
        <a href="/venues">Clear filters</a>
      </form>

      <p aria-live="polite">{venues.totalDocs} {venues.totalDocs === 1 ? 'venue' : 'venues'} found</p>
      {venues.docs.length ? (
        <div className="grid">
          {venues.docs.map((v) => {
            const img = mediaUrl(v.images?.[0], 'card')
            return (
              <article className="card" key={v.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img ? <img className="card__img" src={img} alt="" loading="lazy" /> : <div className="card__img card__img--placeholder" aria-hidden="true" />}
                <div className="card__body">
                  <p className="card__eyebrow">{(v.venueType ?? []).map(relName).filter(Boolean).join(' · ')}</p>
                  <h2 className="card__title"><Link href={`/venues/${v.slug}`}>{v.name}</Link></h2>
                  <p className="card__meta">{[v.area, v.capacity ? `Capacity ${v.capacity}` : null].filter(Boolean).join(' · ')}</p>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="empty">No venues match those filters.</p>
      )}
    </>
  )
}
