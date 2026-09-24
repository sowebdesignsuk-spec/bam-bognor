import Link from 'next/link'
import React from 'react'
import type { Event } from '@/payload-types'
import { formatDate, formatTime, mediaUrl, relName } from '@/lib/site'

export function EventCard({ ev, next }: { ev: Event; next: Date }) {
  const img = mediaUrl(ev.poster, 'card')
  const cats = (ev.categories ?? []).map(relName).filter(Boolean)
  return (
    <article className="card">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className="card__img" loading="lazy" />
      ) : (
        <div className="card__img card__img--placeholder" aria-hidden="true" />
      )}
      <div className="card__body">
        {cats.length > 0 && <p className="card__eyebrow">{cats.join(' · ')}</p>}
        <h3 className="card__title">
          <Link href={`/whats-on/${ev.slug}`}>{ev.title}</Link>
        </h3>
        <p className="card__meta">
          <time dateTime={next.toISOString()}>
            {formatDate(next)}, {formatTime(next)}
          </time>
          {relName(ev.venue) && <> · {relName(ev.venue)}</>}
        </p>
        <p className="card__meta">{ev.price?.isFree ? 'Free' : ev.price?.priceText}</p>
      </div>
    </article>
  )
}
