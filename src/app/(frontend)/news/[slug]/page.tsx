import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'
import { DetailHero, type Chip } from '@/components/DetailHero'
import { Icon } from '@/components/Icons'
import { WaveUnderline } from '@/components/Wave'
import { formatDate, getPayloadClient, mediaUrl, relName } from '@/lib/site'

export const revalidate = 300

async function getPost(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'posts', where: { slug: { equals: slug } }, depth: 1, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getPost((await params).slug)
  const og = p ? mediaUrl(p.meta?.image ?? p.heroImage, 'og') : null
  return p ? { title: p.meta?.title || p.title, description: p.meta?.description || p.excerpt || undefined, openGraph: og ? { images: [og] } : undefined } : {}
}

/** Rough reading time from the rich text (200 words per minute). */
const readingMinutes = (content: unknown): number => {
  const words = JSON.stringify(content ?? '').match(/"text":"([^"]*)"/g)?.join(' ').split(/\s+/).length ?? 0
  return Math.max(1, Math.round(words / 200))
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPost((await params).slug)
  if (!p) notFound()
  const payload = await getPayloadClient()
  const more = await payload.find({
    collection: 'posts',
    where: { id: { not_equals: p.id } },
    sort: '-publishedAt',
    limit: 3,
    depth: 1,
    overrideAccess: false,
  })
  const img = mediaUrl(p.heroImage, 'card') ?? mediaUrl(p.heroImage)
  const url = `${process.env.NEXT_PUBLIC_SITE_URL || ''}/news/${p.slug}`
  const chips: Chip[] = []
  if (p.publishedAt) chips.push({ icon: 'calendar', text: <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time> })
  if (relName(p.author)) chips.push({ icon: 'user', text: relName(p.author) })
  chips.push({ icon: 'book', text: `${readingMinutes(p.content)} min read` })

  const share = [
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: 'X / Twitter', href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(p.title)}` },
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${p.title} ${url}`)}` },
    { label: 'Email', href: `mailto:?subject=${encodeURIComponent(p.title)}&body=${encodeURIComponent(url)}` },
  ]

  return (
    <article>
      <DetailHero
        back={{ href: '/news', label: 'All news' }}
        eyebrow={relName(p.category) ? [relName(p.category)!] : undefined}
        title={p.title}
        intro={p.excerpt}
        chips={chips}
        image={img}
        imageAlt={typeof p.heroImage === 'object' ? p.heroImage?.alt ?? '' : ''}
      />

      <div className="dbody dbody--article">
        <div className="dbody__main prose prose--article">
          <RichText data={p.content as any} />
        </div>
        <aside className="infocard infocard--share" aria-label="Share this story">
          <h2 className="infocard__title"><Icon name="share" /> Share this story</h2>
          <ul className="share-list">
            {share.map((s) => (
              <li key={s.label}>
                <a href={s.href} target={s.label === 'Email' ? undefined : '_blank'} rel="noopener noreferrer">
                  {s.label}
                  {s.label !== 'Email' && <span className="visually-hidden"> (opens in a new tab)</span>}
                </a>
              </li>
            ))}
          </ul>
          <div className="infocard__actions">
            <Link className="button button--ghost" href="/news">More news</Link>
          </div>
        </aside>
      </div>

      {more.docs.length > 0 && (
        <section className="section" aria-labelledby="more-news">
          <div className="section__head">
            <h2 id="more-news">More from BAM<WaveUnderline className="underline" /></h2>
            <Link href="/news">All news</Link>
          </div>
          <div className="grid grid--3">
            {more.docs.map((m) => {
              const mi = mediaUrl(m.heroImage, 'card')
              return (
                <article className="card" key={m.id}>
                  {mi ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="card__img" src={mi} alt="" loading="lazy" />
                  ) : (
                    <div className="card__img card__img--placeholder" aria-hidden="true" />
                  )}
                  <div className="card__body">
                    {relName(m.category) && <p className="card__eyebrow">{relName(m.category)}</p>}
                    <h3 className="card__title"><Link href={`/news/${m.slug}`}>{m.title}</Link></h3>
                    {m.publishedAt && <p className="card__meta"><time dateTime={m.publishedAt}>{formatDate(m.publishedAt)}</time></p>}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </article>
  )
}
