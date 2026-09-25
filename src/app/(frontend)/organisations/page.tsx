import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import type { Where } from 'payload'
import { DetailHero } from '@/components/DetailHero'
import { OrganisationCard } from '@/components/DirectoryCards'
import { Icon } from '@/components/Icons'
import { getPayloadClient } from '@/lib/site'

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
  const filtered = and.length > 0

  return (
    <>
      <DetailHero
        tagline="the people behind it all"
        title="Organisations"
        intro="Choirs, bands, theatre companies, heritage societies and community groups that make Bognor's cultural life happen."
        image="/brand/explore/organisations.jpg"
      >
        <form className="filters filters--hero" role="search" aria-label="Filter organisations">
          <label>Name or activity<input name="q" type="search" defaultValue={sp.q} placeholder="e.g. choir, history" /></label>
          <label>
            Type
            <select name="type" defaultValue={sp.type ?? ''}>
              <option value="">All types</option>
              {types.docs.map((t) => <option key={t.id} value={t.slug ?? ''}>{t.name}</option>)}
            </select>
          </label>
          <button type="submit"><Icon name="people" size={18} /> Show organisations</button>
        </form>
      </DetailHero>

      <nav className="quickfilters" aria-label="Organisation types">
        <ul>
          <li><Link href="/organisations" aria-current={!sp.type ? 'page' : undefined}>All</Link></li>
          {types.docs.map((t) => (
            <li key={t.id}><Link href={`/organisations?type=${t.slug}`} aria-current={sp.type === t.slug ? 'page' : undefined}>{t.name}</Link></li>
          ))}
        </ul>
      </nav>

      <div className="results-bar">
        <p aria-live="polite"><strong>{orgs.totalDocs}</strong> {orgs.totalDocs === 1 ? 'organisation' : 'organisations'}{filtered ? ' match your search' : ''}</p>
        {filtered && <Link href="/organisations" className="results-bar__clear">Clear filters</Link>}
      </div>
      {orgs.docs.length ? (
        <div className="grid grid--3">{orgs.docs.map((o) => <OrganisationCard key={o.id} o={o} />)}</div>
      ) : (
        <div className="empty empty--big">
          <h2>No organisations match</h2>
          <p>Try a different word, or <Link href="/organisations">see them all</Link>.</p>
        </div>
      )}
      <aside className="cta-band">
        <div>
          <h2>Part of a local group?</h2>
          <p>Add your organisation for free and share your events with the town. Already listed? Open it and choose “Claim this listing”.</p>
        </div>
        <div className="cta-row">
          <Link className="button" href="/members/listings/new?type=organisation">Add your organisation</Link>
          <Link className="button button--ghost" href="/membership">Join BAM</Link>
        </div>
      </aside>
    </>
  )
}
