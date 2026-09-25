import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import React from 'react'
import { Blocks, Buttons } from '@/components/Blocks'
import { DetailHero } from '@/components/DetailHero'
import { Icon, type IconName } from '@/components/Icons'
import { WaveUnderline } from '@/components/Wave'
import { pageMetadata } from '@/lib/pages'
import { getPayloadClient, mediaUrl } from '@/lib/site'

/** CMS-managed pages: About, Membership, Contact, Privacy, Cookies, Accessibility, etc. */
export const revalidate = 300

const HERO: Record<string, { image?: string; tagline?: string }> = {
  about: { image: '/brand/explore/about.jpg', tagline: 'hello from the seaside' },
  contact: { image: '/brand/explore/contact.jpg', tagline: 'drop us a line' },
  membership: { image: '/brand/explore/membership.jpg', tagline: 'join the BAM family' },
  donate: { image: '/brand/explore/membership.jpg', tagline: 'every pound helps' },
}

async function getPage(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, depth: 2, limit: 1, overrideAccess: false })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return pageMetadata((await getPage((await params).slug)) as any)
}

const hasContent = (c: any) => Boolean(c?.root?.children?.some((n: any) => n.children?.length || n.type !== 'paragraph'))

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug === 'home') permanentRedirect('/')
  const p = await getPage(slug)
  if (!p) notFound()
  const hero = HERO[slug] ?? {}

  return (
    <article>
      <DetailHero
        tagline={p.tagline || hero.tagline}
        title={p.title}
        intro={p.intro}
        image={mediaUrl(p.heroImage, 'card') ?? mediaUrl(p.heroImage) ?? hero.image}
        imageAlt={(p.heroImage as any)?.alt ?? ''}
        actions={p.heroButtons?.length ? <Buttons items={p.heroButtons as any} /> : undefined}
      />
      {hasContent(p.content) && (
        <div className="page-body prose">
          <RichText data={p.content as any} />
        </div>
      )}
      <Blocks blocks={p.layout} />
      {slug === 'about' && <AboutExtras />}
      {slug === 'membership' && <MembershipExtras />}
      {slug === 'contact' && <ContactExtras />}
    </article>
  )
}

/* ---------------- About ---------------- */
async function AboutExtras() {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()
  const [events, venues, orgs] = await Promise.all([
    payload.count({ collection: 'events', where: { and: [{ status: { equals: 'published' } }, { listUntil: { greater_than_equal: now } }] } }),
    payload.count({ collection: 'venues', where: { _status: { equals: 'published' } } }),
    payload.count({ collection: 'organisations', where: { _status: { equals: 'published' } } }),
  ])
  const pillars: { icon: IconName; title: string; text: string }[] = [
    { icon: 'music', title: 'Music', text: 'Gigs, open mics, choirs and bands, from the pier to the pub.' },
    { icon: 'stage', title: 'Arts & theatre', text: 'Exhibitions, performances and workshops for every age.' },
    { icon: 'book', title: 'Heritage', text: 'Walks, talks and stories that celebrate Bognor’s past.' },
    { icon: 'people', title: 'Community', text: 'Bringing people, groups and venues together.' },
  ]
  return (
    <>
      <section className="section" aria-labelledby="what-we-do">
        <div className="section__head"><h2 id="what-we-do">What BAM is about<WaveUnderline className="underline" /></h2></div>
        <ul className="pillars">
          {pillars.map((x) => (
            <li key={x.title}>
              <span className="pillars__icon"><Icon name={x.icon} size={28} /></span>
              <h3>{x.title}</h3>
              <p>{x.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="section stats bleed" aria-label="BAM in numbers">
        <ul>
          <li><strong>{events.totalDocs}</strong><span>upcoming events</span></li>
          <li><strong>{venues.totalDocs}</strong><span>venues</span></li>
          <li><strong>{orgs.totalDocs}</strong><span>local organisations</span></li>
        </ul>
      </section>
      <CtaBand title="Want to be part of it?" text="Join BAM to list your events, connect with other creatives and help shape the town’s cultural life." primary={{ href: '/membership', label: 'Become a member' }} secondary={{ href: '/whats-on', label: "See what's on" }} />
    </>
  )
}

/* ---------------- Membership ---------------- */
async function MembershipExtras() {
  const payload = await getPayloadClient()
  const tiers = await payload.find({ collection: 'membership-tiers', where: { and: [{ active: { equals: true } }, { public: { not_equals: false } }] }, sort: 'sortOrder', limit: 10, depth: 0 })
  const steps = [
    { n: 1, title: 'Apply online', text: 'Tell us a little about you and what you do. It takes about five minutes.' },
    { n: 2, title: 'We take a look', text: 'A BAM volunteer reviews your application, usually within a week.' },
    { n: 3, title: 'You’re in!', text: 'We’ll email you a link to set your password. Paid members get a secure payment link too.' },
  ]
  return (
    <>
      {tiers.docs.length > 0 && (
        <section className="section" aria-labelledby="tiers">
          <div className="section__head"><h2 id="tiers">Choose your membership<WaveUnderline className="underline" /></h2></div>
          <ul className="tiers">
            {tiers.docs.map((t) => {
              const perks = (t.benefits ?? []).map((b) => b.text).filter(Boolean)
              return (
                <li key={t.id} className={`tier${t.highlightLabel ? ' tier--highlight' : ''}`} data-badge={t.highlightLabel || undefined}>
                  <h3>{t.name}</h3>
                  <p className="tier__price">
                    {t.isPaid ? <><strong>£{t.annualPrice ?? '—'}</strong> <span>a year</span></> : <><strong>Free</strong></>}
                  </p>
                  {t.description && <p>{t.description}</p>}
                  {perks.length > 0 && (
                    <ul className="tier__perks">
                      {perks.map((perk) => <li key={perk}><Icon name="check" size={18} /> {perk}</li>)}
                    </ul>
                  )}
                  <Link className={`button${t.highlightLabel ? '' : ' button--ghost'}`} href={`/membership/apply?tier=${t.slug}`}>
                    Join as {t.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <section className="section" aria-labelledby="how">
        <div className="section__head"><h2 id="how">How it works<WaveUnderline className="underline" /></h2></div>
        <ol className="steps">
          {steps.map((s) => (
            <li key={s.n}>
              <span className="steps__n" aria-hidden="true">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <CtaBand title="Questions about joining?" text="We’re happy to help. Get in touch and a volunteer will get back to you." primary={{ href: '/membership/apply', label: 'Apply now' }} secondary={{ href: '/contact', label: 'Contact us' }} />
    </>
  )
}

/* ---------------- Contact ---------------- */
async function ContactExtras() {
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 }).catch(() => null)
  const c = settings?.contact
  const cards: { icon: IconName; title: string; body: React.ReactNode }[] = []
  if (c?.email) cards.push({ icon: 'mail', title: 'Email us', body: <a href={`mailto:${c.email}`}>{c.email}</a> })
  if (c?.phone) cards.push({ icon: 'phone', title: 'Call us', body: <a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a> })
  if (c?.address) cards.push({ icon: 'pin', title: 'Write to us', body: <span style={{ whiteSpace: 'pre-line' }}>{c.address}</span> })
  const helpers: { icon: IconName; title: string; text: string; href: string; cta: string }[] = [
    { icon: 'calendar', title: 'List an event', text: 'Members can add events to What’s On.', href: '/members', cta: 'Member area' },
    { icon: 'people', title: 'Join BAM', text: 'Artists, groups and venues are all welcome.', href: '/membership', cta: 'Membership' },
    { icon: 'building', title: 'Add your venue', text: 'Help us build the venue directory.', href: '/venues', cta: 'Venue directory' },
  ]
  return (
    <>
      <section className="section" aria-labelledby="get-in-touch">
        <div className="section__head"><h2 id="get-in-touch">Get in touch<WaveUnderline className="underline" /></h2></div>
        {cards.length ? (
          <ul className="contact-cards">
            {cards.map((x) => (
              <li key={x.title}>
                <span className="pillars__icon"><Icon name={x.icon} size={26} /></span>
                <h3>{x.title}</h3>
                <p>{x.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Contact details are coming soon. (Admins: add them in Settings → Site settings.)</p>
        )}
        {settings?.socials?.length ? (
          <>
            <h3 className="subhead">Follow BAM</h3>
            <ul className="social-pills">{settings.socials.map((s) => <li key={s.url}><a href={s.url}>{s.platform}</a></li>)}</ul>
          </>
        ) : null}
      </section>
      <section className="section" aria-labelledby="looking-for">
        <div className="section__head"><h2 id="looking-for">Looking for something else?<WaveUnderline className="underline" /></h2></div>
        <ul className="pillars pillars--links">
          {helpers.map((h) => (
            <li key={h.title}>
              <span className="pillars__icon"><Icon name={h.icon} size={28} /></span>
              <h3>{h.title}</h3>
              <p>{h.text}</p>
              <Link href={h.href}>{h.cta} →</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function CtaBand({ title, text, primary, secondary }: { title: string; text: string; primary: { href: string; label: string }; secondary?: { href: string; label: string } }) {
  return (
    <aside className="cta-band">
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="cta-row">
        <Link className="button" href={primary.href}>{primary.label}</Link>
        {secondary && <Link className="button button--ghost" href={secondary.href}>{secondary.label}</Link>}
      </div>
    </aside>
  )
}
