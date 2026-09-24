import Link from 'next/link'
import React from 'react'
import { EventCard } from '@/components/EventCard'
import { formatDate, getPayloadClient, getUpcomingEvents } from '@/lib/site'

export const revalidate = 300

export default async function HomePage() {
  const payload = await getPayloadClient()
  const [featured, upcoming, news, categories] = await Promise.all([
    getUpcomingEvents({ featured: true, limit: 3 }),
    getUpcomingEvents({ limit: 6 }),
    payload.find({ collection: 'posts', sort: '-publishedAt', limit: 3, depth: 0, overrideAccess: false }),
    payload.find({ collection: 'event-categories', sort: 'name', limit: 20, depth: 0 }),
  ])
  const highlight = featured.length ? featured : upcoming.slice(0, 3)

  return (
    <>
      <section className="hero">
        {/* Placeholder copy: BAM to supply the final introduction (spec s4). */}
        <h1>Arts, music, heritage and community in Bognor Regis</h1>
        <p className="lede">
          Bognor Arts &amp; Music (BAM) brings together the town&apos;s artists, musicians, venues and community groups in one place.
        </p>
        <form action="/whats-on" className="filters" role="search" aria-label="Find events">
          <label>
            What are you looking for?
            <input name="q" type="search" placeholder="e.g. jazz, open mic, exhibition" />
          </label>
          <label>
            Category
            <select name="category" defaultValue="">
              <option value="">All categories</option>
              {categories.docs.map((c) => <option key={c.id} value={c.slug ?? ''}>{c.name}</option>)}
            </select>
          </label>
          <button type="submit">Find events</button>
        </form>
        <div className="cta-row">
          <Link className="button" href="/membership">Join BAM</Link>
          <Link className="button button--ghost" href="/members">Submit an event (members)</Link>
        </div>
      </section>

      <section className="section" aria-labelledby="coming-up">
        <div className="section__head">
          <h2 id="coming-up">Coming up</h2>
          <Link href="/whats-on">See all events</Link>
        </div>
        {highlight.length ? (
          <div className="grid">{highlight.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div>
        ) : (
          <p className="empty">No upcoming events yet.</p>
        )}
      </section>

      <section className="section" aria-labelledby="explore">
        <h2 id="explore">Explore</h2>
        <ul className="inline-list">
          <li><Link className="button button--ghost" href="/whats-on">What&apos;s On</Link></li>
          <li><Link className="button button--ghost" href="/venues">Venues</Link></li>
          <li><Link className="button button--ghost" href="/organisations">Organisations</Link></li>
          <li><Link className="button button--ghost" href="/membership">Membership</Link></li>
          <li><Link className="button button--ghost" href="/news">News</Link></li>
        </ul>
      </section>

      <section className="section" aria-labelledby="latest-news">
        <div className="section__head">
          <h2 id="latest-news">Latest news</h2>
          <Link href="/news">All news</Link>
        </div>
        {news.docs.length ? (
          <div className="grid">
            {news.docs.map((p) => (
              <article className="card" key={p.id}>
                <div className="card__body">
                  <h3 className="card__title"><Link href={`/news/${p.slug}`}>{p.title}</Link></h3>
                  {p.publishedAt && <p className="card__meta">{formatDate(p.publishedAt)}</p>}
                  {p.excerpt && <p>{p.excerpt}</p>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty">No news yet.</p>
        )}
      </section>

      <section className="section" aria-labelledby="newsletter">
        <h2 id="newsletter">Get the newsletter</h2>
        {/* Wired to Brevo (double opt-in) in the build phase. */}
        <p className="empty">Newsletter sign-up coming soon.</p>
      </section>
    </>
  )
}
