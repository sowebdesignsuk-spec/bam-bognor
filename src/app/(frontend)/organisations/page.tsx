import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import type { Where } from 'payload'
import { getPayloadClient, mediaUrl, relName } from '@/lib/site'

export const metadata: Metadata = { title: 'Organisations', description: 'Local arts, music, heritage and community organisations in Bognor Regis.' }
export const dynamic = 'force-dynamic'

export default async function OrganisationsPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const and: Where[] = []
  if (sp.q) and.push({ or: [{ name: { like: sp.q } }, { activities: { like: sp.q } }, { shortDescription: { like: sp.q } }] })
  if (sp.type) and.push({ 'organisationType.slug': { equals: sp.type } })

  const [orgs, types] = await Promise.all([
    payload.find({ collection: 'organisations', where: and.length ? { and } : undefined, sort: 'name', limit: 200, depth: 1, overrideAccess: false }),
    payload.find({ collection: 'organisation-types', sort: 'name', limit: 50, depth: 0 }),
  ])

  return (
    <>
      <h1>Organisations</h1>
      <form className="filters" role="search" aria-label="Filter organisations">
        <label>Name or activity<input name="q" type="search" defaultValue={sp.q} /></label>
        <label>
          Type
          <select name="type" defaultValue={sp.type ?? ''}>
            <option value="">Any</option>
            {types.docs.map((t) => <option key={t.id} value={t.slug ?? ''}>{t.name}</option>)}
          </select>
        </label>
        <button type="submit">Show organisations</button>
        <a href="/organisations">Clear filters</a>
      </form>
      <p aria-live="polite">{orgs.totalDocs} found</p>
      {orgs.docs.length ? (
        <div className="grid">
          {orgs.docs.map((o) => {
            const logo = mediaUrl(o.logo, 'thumbnail')
            return (
              <article className="card" key={o.id}>
                <div className="card__body">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {logo && <img src={logo} alt="" width={80} height={60} style={{ objectFit: 'contain', marginBottom: 8 }} />}
                  <p className="card__eyebrow">{(o.organisationType ?? []).map(relName).filter(Boolean).join(' · ')}</p>
                  <h2 className="card__title"><Link href={`/organisations/${o.slug}`}>{o.name}</Link></h2>
                  {o.shortDescription && <p className="card__meta">{o.shortDescription}</p>}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="empty">No organisations match those filters.</p>
      )}
    </>
  )
}
