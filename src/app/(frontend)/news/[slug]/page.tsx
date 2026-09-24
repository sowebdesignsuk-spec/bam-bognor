import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { formatDate, getPayloadClient, mediaUrl, relName } from '@/lib/site'

export const revalidate = 300

async function getPost(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'posts', where: { slug: { equals: slug } }, depth: 1, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getPost((await params).slug)
  return p ? { title: p.meta?.title || p.title, description: p.meta?.description || p.excerpt || undefined } : {}
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPost((await params).slug)
  if (!p) notFound()
  const img = mediaUrl(p.heroImage, 'hero')
  const url = `${process.env.NEXT_PUBLIC_SITE_URL || ''}/news/${p.slug}`

  return (
    <article style={{ maxWidth: '72ch' }}>
      <p><Link href="/news">← All news</Link></p>
      {relName(p.category) && <p className="card__eyebrow">{relName(p.category)}</p>}
      <h1>{p.title}</h1>
      <p className="card__meta">
        {p.publishedAt && <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>}
        {relName(p.author) && <> · {relName(p.author)}</>}
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img && <img src={img} alt={typeof p.heroImage === 'object' ? p.heroImage?.alt ?? '' : ''} style={{ borderRadius: 10, margin: '16px 0' }} />}
      <RichText data={p.content as any} />
      {/* Share links: plain URLs, no tracking scripts. */}
      <h2>Share</h2>
      <ul className="inline-list">
        <li><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a></li>
        <li><a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(p.title)}`} target="_blank" rel="noopener noreferrer">X / Twitter</a></li>
        <li><a href={`https://wa.me/?text=${encodeURIComponent(`${p.title} ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
        <li><a href={`mailto:?subject=${encodeURIComponent(p.title)}&body=${encodeURIComponent(url)}`}>Email</a></li>
      </ul>
    </article>
  )
}
