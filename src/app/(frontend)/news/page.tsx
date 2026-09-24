import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'
import { NewsCard } from '@/components/DirectoryCards'
import { getPayloadClient } from '@/lib/site'

export const metadata: Metadata = { title: 'News', description: "News, interviews and what's happening across Bognor's arts and music scene." }
export const dynamic = 'force-dynamic'

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const sp = await searchParams
  const page = Number(sp.page) || 1
  const payload = await getPayloadClient()
  const [posts, cats] = await Promise.all([
    payload.find({
      collection: 'posts',
      where: sp.category ? { 'category.slug': { equals: sp.category } } : undefined,
      sort: '-publishedAt',
      limit: 13,
      page,
      depth: 1,
      overrideAccess: false,
    }),
    payload.find({ collection: 'news-categories', sort: 'name', limit: 50, depth: 0 }),
  ])
  // First page: lead story shown large, the rest in a grid.
  const [lead, ...rest] = page === 1 ? posts.docs : [undefined, ...posts.docs]
  const link = (params: Record<string, string | undefined>) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString()
    return q ? `/news?${q}` : '/news'
  }

  return (
    <>
      <DetailHero
        tagline="what's happening"
        title="News"
        intro="Stories, interviews, announcements and calls for participation from around Bognor's arts, music and community scene."
        image="/brand/explore/news.jpg"
      />

      <nav className="quickfilters" aria-label="News categories">
        <ul>
          <li><Link href="/news" aria-current={!sp.category ? 'page' : undefined}>All stories</Link></li>
          {cats.docs.map((c) => (
            <li key={c.id}><Link href={link({ category: c.slug ?? undefined })} aria-current={sp.category === c.slug ? 'page' : undefined}>{c.name}</Link></li>
          ))}
        </ul>
      </nav>

      {posts.docs.length ? (
        <>
          {lead && (
            <div className="lead-story">
              <NewsCard p={lead} featured />
            </div>
          )}
          {rest.length > 0 && <div className="grid grid--3">{rest.map((p) => p && <NewsCard key={p.id} p={p} />)}</div>}
        </>
      ) : (
        <div className="empty empty--big">
          <h2>No stories here yet</h2>
          <p><Link href="/news">See all news</Link>.</p>
        </div>
      )}

      {posts.totalPages > 1 && (
        <nav aria-label="Pagination" className="pager">
          {posts.hasPrevPage ? <Link className="button button--ghost" href={link({ category: sp.category, page: String(posts.prevPage) })}>← Newer stories</Link> : <span />}
          <span>Page {posts.page} of {posts.totalPages}</span>
          {posts.hasNextPage ? <Link className="button button--ghost" href={link({ category: sp.category, page: String(posts.nextPage) })}>Older stories →</Link> : <span />}
        </nav>
      )}
    </>
  )
}
