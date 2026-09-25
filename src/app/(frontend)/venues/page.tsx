import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import type { Where } from 'payload'
import { capacityBands } from '@/collections/Venues'
import { DetailHero } from '@/components/DetailHero'
import { VenueCard } from '@/components/DirectoryCards'
import { Icon } from '@/components/Icons'
import { getPayloadClient } from '@/lib/site'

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
  for (const a of arr(sp.access)) and.push({ 'accessibilityFeatures.slug': { equals: a } })
  for (const f of arr(sp.facility)) and.push({ 'facilities.slug': { equals: f } })

  const [venues, all, types, access, facilities] = await Promise.all([
    payload.find({ collection: 'venues', where: and.length ? { and } : undefined, sort: 'name', limit: 200, depth: 1, overrideAccess: false }),
    payload.find({ collection: 'venues', limit: 500, depth: 0, overrideAccess: false, select: { area: true } }),
    payload.find({ collection: 'venue-types', sort: 'name', limit: 50, depth: 0 }),
    payload.find({ collection: 'accessibility-features', sort: 'name', limit: 50, depth: 0 }),
    payload.find({ collection: 'facilities', sort: 'name', limit: 50, depth: 0 }),
  ])
  const areas = [...new Set(all.docs.map((v) => v.area).filter(Boolean))].sort() as string[]
  const filtered = and.length > 0

  return (
    <>
      <DetailHero
        tagline="find your stage"
        title="Venue directory"
        intro="Halls, pubs, galleries, cafés and outdoor spaces across Bognor Regis. Find the right place for your event, with accessibility information up front."
        image="/brand/explore/venues.jpg"
      >
        <form className="filters filters--hero" role="search" aria-label="Filter venues">
          <label>Name or area<input name="q" type="search" defaultValue={sp.q} /></label>
          <label>
            Type of venue
            <select name="type" defaultValue={sp.type ?? ''}>
              <option value="">Any type</option>
              {types.docs.map((t) => <option key={t.id} value={t.slug ?? ''}>{t.name}</option>)}
            </select>
          </label>
          <label>
            Capacity
            <select name="capacity" defaultValue={sp.capacity ?? ''}>
              <option value="">Any size</option>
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
          <details className="filters__more" open={arr(sp.access).length + arr(sp.facility).length > 0}>
            <summary>Accessibility &amp; facilities</summary>
            <div className="filters__checks">
              {access.docs.length > 0 && (
                <fieldset>
                  <legend>Accessibility</legend>
                  {access.docs.map((a) => (
                    <label key={a.id}>
                      <input type="checkbox" name="access" value={a.slug ?? ''} defaultChecked={arr(sp.access).includes(a.slug ?? '')} /> {a.name}
                    </label>
                  ))}
                </fieldset>
              )}
              {facilities.docs.length > 0 && (
                <fieldset>
                  <legend>Facilities</legend>
                  {facilities.docs.map((f) => (
                    <label key={f.id}>
                      <input type="checkbox" name="facility" value={f.slug ?? ''} defaultChecked={arr(sp.facility).includes(f.slug ?? '')} /> {f.name}
                    </label>
                  ))}
                </fieldset>
              )}
            </div>
          </details>
          <button type="submit"><Icon name="pin" size={18} /> Show venues</button>
        </form>
      </DetailHero>

      <div className="results-bar">
        <p aria-live="polite"><strong>{venues.totalDocs}</strong> {venues.totalDocs === 1 ? 'venue' : 'venues'}{filtered ? ' match your search' : ' in the directory'}</p>
        {filtered && <Link href="/venues" className="results-bar__clear">Clear filters</Link>}
      </div>
      {venues.docs.length ? (
        <div className="grid grid--4">{venues.docs.map((v) => <VenueCard key={v.id} v={v} />)}</div>
      ) : (
        <div className="empty empty--big">
          <h2>No venues match those filters</h2>
          <p>Try removing a filter, or <Link href="/venues">see all venues</Link>.</p>
        </div>
      )}
      <aside className="cta-band">
        <div>
          <h2>Run a venue in Bognor?</h2>
          <p>Get listed for free so local artists, musicians and groups can find you. Already listed? Open your venue and choose “Claim this listing”.</p>
        </div>
        <div className="cta-row">
          <Link className="button" href="/members/listings/new?type=venue">Add your venue</Link>
        </div>
      </aside>
    </>
  )
}
