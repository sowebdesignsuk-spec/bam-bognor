import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { formatDate, getPayloadClient, mediaUrl, relName } from '@/lib/site'

export const metadata: Metadata = { title: 'News', description: "News, interviews and what's happening across Bognor's arts and music scene." }
export const dynamic = 'force-dynamic'

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [posts, cats] = await Promise.all([
    payload.find({
      collection: 'posts',
      where: sp.category ? { 'category.slug': { equals: sp.category } } : undefined,
      sort: '-publishedAt',
      limit: 12,
      page: Number(sp.page) || 1,
      depth: 1,
      overrideAccess: false,
    }),
    payload.find({ collection: 'news-categories', sort: 'name', limit: 50, depth: 0 }),
  ])

  return (
    <>
      <h1>News</h1>
      <nav aria-label="News categories">
        <ul className="inline-list">
          <li><Link href="/news" aria-current={!sp.category ? 'page' : undefined}>All</Link></li>
          {cats.docs.map((c) => (
            <li key={c.id}><Link href={`/news?category=${c.slug}`} aria-current={sp.category === c.slug ? 'page' : undefined}>{c.name}</Link></li>
          ))}
        </ul>
      </nav>
      {posts.docs.length ? (
        <div className="grid">
          {posts.docs.map((p) => {
            const img = mediaUrl(p.heroImage, 'card')
            return (
              <article className="card" key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img ? <img className="card__img" src={img} alt="" loading="lazy" /> : <div className="card__img card__img--placeholder" aria-hidden="true" />}
                <div className="card__body">
                  {relName(p.category) && <p className="card__eyebrow">{relName(p.category)}</p>}
                  <h2 className="card__title"><Link href={`/news/${p.slug}`}>{p.title}</Link></h2>
                  {p.publishedAt && <p className="card__meta"><time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time></p>}
                  {p.excerpt && <p>{p.excerpt}</p>}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="empty">No news yet.</p>
      )}
      {posts.totalPages > 1 && (
        <nav aria-label="Pagination" className="cta-row">
          {posts.hasPrevPage && <Link href={`/news?${new URLSearchParams({ ...(sp.category ? { category: sp.category } : {}), page: String(posts.prevPage) })}`}>← Newer</Link>}
          {posts.hasNextPage && <Link href={`/news?${new URLSearchParams({ ...(sp.category ? { category: sp.category } : {}), page: String(posts.nextPage) })}`}>Older →</Link>}
        </nav>
      )}
    </>
  )
}
