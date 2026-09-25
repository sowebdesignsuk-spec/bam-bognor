import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { Blocks, Buttons } from '@/components/Blocks'
import { EventCard } from '@/components/EventCard'
import { WaveDivider, WaveUnderline } from '@/components/Wave'
import { getPageBySlug, pageMetadata } from '@/lib/pages'
import { formatDate, getPayloadClient, getUpcomingEvents, mediaUrl } from '@/lib/site'

export const revalidate = 300

const DEFAULT_TITLE = 'Arts, music, heritage & community in Bognor Regis'
const DEFAULT_INTRO = "Bognor Arts & Music brings together the town's artists, musicians, venues and community groups, so there's always something on."

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getPageBySlug('home'), { title: 'Bognor Arts & Music (BAM)', description: DEFAULT_INTRO })
}

export default async function HomePage() {
  const payload = await getPayloadClient()
  // Everything in the banner and the section headings is edited in Admin → Pages → Home.
  const page = await getPageBySlug('home')
  const h = page?.home ?? {}
  const show = (v: boolean | null | undefined) => v !== false
  const buttons = page?.heroButtons?.length
    ? page.heroButtons
    : [
        { label: 'Join BAM', url: '/membership', style: 'primary' },
        { label: 'Submit an event', url: '/members', style: 'ghost' },
      ]
  const heroImg = mediaUrl(page?.heroImage, 'card') ?? mediaUrl(page?.heroImage)
  const custom = <Blocks blocks={page?.layout} />
  const customAfterNews = h.customSectionsPosition === 'afterNews'
  const [featured, upcoming, news, categories] = await Promise.all([
    getUpcomingEvents({ featured: true, limit: 4 }),
    getUpcomingEvents({ limit: 8 }),
    payload.find({ collection: 'posts', sort: '-publishedAt', limit: 4, depth: 1, overrideAccess: false }),
    payload.find({ collection: 'event-categories', sort: 'name', limit: 20, depth: 0 }),
  ])
  // Four cards: featured events first, topped up with the next upcoming events.
  const highlight = [...featured, ...upcoming.filter((u) => !featured.some((f) => f.ev.id === u.ev.id))].slice(0, 4)
    .sort((a, b) => a.next.getTime() - b.next.getTime())

  return (
    <>
      <section className="hero bleed" aria-labelledby="hero-title">
        <div className="hero__grid">
          <div>
            <p className="script hero__eyebrow" aria-hidden="true">{page?.tagline ?? "what's on in bognor"}</p>
            <h1 id="hero-title">{page?.title || DEFAULT_TITLE}</h1>
            <p className="lede">{page?.intro || DEFAULT_INTRO}</p>
            {show(page?.showSearch) && (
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
            )}
            <Buttons items={buttons as any} />
          </div>
          {heroImg ? (
            <figure className="dhero__postcard hero__postcard">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={heroImg} alt={(page?.heroImage as any)?.alt ?? ''} />
            </figure>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="hero__logo" src="/brand/bam-art-white.webp" alt="" width={360} height={360} />
          )}
        </div>
        <WaveDivider className="hero-wave" />
      </section>

      {show(h.showComingUp) && (
      <section className="section" aria-labelledby="coming-up">
        <div className="section__head">
          <h2 id="coming-up">{h.comingUpHeading || 'Coming up'}<WaveUnderline className="underline" /></h2>
          <Link href="/whats-on">See all events</Link>
        </div>
        {highlight.length ? (
          <div className="grid grid--4">{highlight.map(({ ev, next }) => <EventCard key={ev.id} ev={ev} next={next} />)}</div>
        ) : (
          <p className="empty">No upcoming events yet.</p>
        )}
      </section>
      )}

      {!customAfterNews && custom}

      {show(h.showExplore) && (
      <section className="section section--sand bleed postcards-section" aria-labelledby="explore">
        <div className="section__head">
          <h2 id="explore">
            {h.exploreHeading || 'Explore BAM'}<WaveUnderline className="underline" />
          </h2>
          {h.exploreTagline !== '' && <p className="script postcards-section__tag" aria-hidden="true">{h.exploreTagline ?? 'wish you were here!'}</p>}
        </div>
        <ul className="postcards">
          {[
            { href: '/whats-on', label: "What's On", desc: 'Gigs, shows, exhibitions & more', img: 'whats-on' },
            { href: '/venues', label: 'Venues', desc: 'Find a space for your event', img: 'venues' },
            { href: '/organisations', label: 'Organisations', desc: 'Local groups & societies', img: 'organisations' },
            { href: '/membership', label: 'Membership', desc: 'Join the BAM community', img: 'membership' },
            { href: '/news', label: 'News', desc: 'Stories from around town', img: 'news' },
          ].map((t) => (
            <li key={t.href} className="postcard">
              <Link href={t.href} className="postcard__link">
                {/* Decorative illustration: the link text says where it goes. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="postcard__img" src={`/brand/explore/${t.img}.jpg`} alt="" width={800} height={500} loading="lazy" />
                <span className="postcard__stamp" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/bam-logo-128.png" alt="" width={44} height={44} />
                </span>
                <span className="postcard__postmark" aria-hidden="true" />
                <span className="postcard__caption">
                  <span className="postcard__title">{t.label}</span>
                  <span className="postcard__desc">{t.desc}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      )}

      {show(h.showNews) && (
      <section className="section" aria-labelledby="latest-news">
        <div className="section__head">
          <h2 id="latest-news">{h.newsHeading || 'Latest news'}<WaveUnderline className="underline" /></h2>
          <Link href="/news">All news</Link>
        </div>
        {news.docs.length ? (
          <div className="grid grid--4">
            {news.docs.map((p) => (
              <article className="card" key={p.id}>
                {mediaUrl(p.heroImage, 'card') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="card__img" src={mediaUrl(p.heroImage, 'card')!} alt="" loading="lazy" />
                ) : (
                  <div className="card__img card__img--placeholder" aria-hidden="true" />
                )}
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
      )}

      {customAfterNews && custom}

      {show(h.showNewsletter) && (
      <section className="section" aria-labelledby="newsletter">
        <div className="section__head"><h2 id="newsletter">Get the newsletter<WaveUnderline className="underline" /></h2></div>
        {/* Wired to Brevo (double opt-in) in the build phase. */}
        <p className="empty">Newsletter sign-up coming soon.</p>
      </section>
      )}
    </>
  )
}
