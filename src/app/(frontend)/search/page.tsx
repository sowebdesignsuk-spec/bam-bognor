import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { getPayloadClient } from '@/lib/site'

export const metadata: Metadata = { title: 'Search', robots: { index: false } }
export const dynamic = 'force-dynamic'

const PATHS: Record<string, { base: string; label: string }> = {
  events: { base: '/whats-on', label: 'Event' },
  venues: { base: '/venues', label: 'Venue' },
  organisations: { base: '/organisations', label: 'Organisation' },
  posts: { base: '/news', label: 'News' },
}

/** Site-wide search across events, venues, organisations and news (spec s12). */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const payload = await getPayloadClient()
  const results = q
    ? await payload.find({
        collection: 'search',
        where: { and: [{ isPublic: { equals: true } }, { or: [{ title: { like: q } }, { excerpt: { like: q } }] }] },
        sort: 'priority',
        limit: 50,
        depth: 0,
      })
    : null

  return (
    <>
      <h1>Search</h1>
      <form className="filters" role="search">
        <label>Search for<input name="q" type="search" defaultValue={q} /></label>
        <button type="submit">Search</button>
      </form>
      {results && (
        <>
          <p aria-live="polite">{results.totalDocs} {results.totalDocs === 1 ? 'result' : 'results'} for “{q}”</p>
          <ol style={{ paddingLeft: 20 }}>
            {results.docs.map((r: any) => {
              const t = PATHS[r.doc?.relationTo]
              if (!t) return null
              return (
                <li key={r.id} style={{ marginBottom: 12 }}>
                  <span className="card__eyebrow">{t.label}</span><br />
                  <Link href={`${t.base}/${r.slug}`}>{r.title}</Link>
                  {r.excerpt && <p className="card__meta">{r.excerpt}</p>}
                </li>
              )
            })}
          </ol>
        </>
      )}
    </>
  )
}
