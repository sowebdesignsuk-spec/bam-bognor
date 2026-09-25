import Link from 'next/link'
import React from 'react'
import type { Organisation, Post, Venue } from '@/payload-types'
import { formatDate, mediaUrl, relName } from '@/lib/site'
import { Icon } from './Icons'

const names = (xs?: unknown[] | null) => (xs ?? []).map(relName).filter(Boolean) as string[]

export function VenueCard({ v }: { v: Venue }) {
  const img = mediaUrl(v.images?.[0], 'card')
  const access = names(v.accessibilityFeatures)
  return (
    <article className="card">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card__img" src={img} alt="" loading="lazy" />
      ) : (
        <div className="card__img card__img--placeholder" aria-hidden="true" />
      )}
      <div className="card__body">
        {names(v.venueType).length > 0 && <p className="card__eyebrow">{names(v.venueType).join(' · ')}</p>}
        <h2 className="card__title"><Link href={`/venues/${v.slug}`}>{v.name}</Link></h2>
        <ul className="card__facts">
          {v.area && <li><Icon name="pin" size={16} /> {v.area}</li>}
          {v.capacity ? <li><Icon name="people" size={16} /> Up to {v.capacity}</li> : null}
          {access.includes('Step-free access') && <li><Icon name="access" size={16} /> Step-free</li>}
          {(v as any).managers?.length ? <li className="card__verified"><Icon name="check" size={16} /> Verified</li> : null}
        </ul>
      </div>
    </article>
  )
}

export function OrganisationCard({ o }: { o: Organisation }) {
  const logo = mediaUrl(o.logo, 'card')
  const initials = o.name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')
  return (
    <article className="card card--org">
      <div className="card__logo" aria-hidden="true">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" loading="lazy" />
        ) : (
          <span>{initials || 'BAM'}</span>
        )}
      </div>
      <div className="card__body">
        {names(o.organisationType).length > 0 && <p className="card__eyebrow">{names(o.organisationType).join(' · ')}</p>}
        <h2 className="card__title"><Link href={`/organisations/${o.slug}`}>{o.name}</Link></h2>
        {o.shortDescription && <p className="card__meta">{o.shortDescription}</p>}
        {(o as any).managers?.length ? <p className="card__verified"><Icon name="check" size={16} /> Verified</p> : null}
      </div>
    </article>
  )
}

export function NewsCard({ p, featured = false, headingLevel = 2 }: { p: Post; featured?: boolean; headingLevel?: 2 | 3 }) {
  const img = mediaUrl(p.heroImage, featured ? 'hero' : 'card') ?? mediaUrl(p.heroImage)
  const H = `h${headingLevel}` as 'h2' | 'h3'
  return (
    <article className={`card${featured ? ' card--featured' : ''}`}>
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card__img" src={img} alt="" loading={featured ? 'eager' : 'lazy'} />
      ) : (
        <div className="card__img card__img--placeholder" aria-hidden="true" />
      )}
      <div className="card__body">
        {relName(p.category) && <p className="card__eyebrow">{relName(p.category)}</p>}
        <H className="card__title"><Link href={`/news/${p.slug}`}>{p.title}</Link></H>
        {p.publishedAt && <p className="card__meta"><time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time></p>}
        {p.excerpt && <p className="card__excerpt">{p.excerpt}</p>}
      </div>
    </article>
  )
}
