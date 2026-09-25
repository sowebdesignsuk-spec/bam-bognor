import Link from 'next/link'
import React from 'react'
import { Icon, type IconName } from './Icons'
import { PhotoCredit } from './PhotoCredit'
import { WaveDivider } from './Wave'

export type Chip = { icon: IconName; text: React.ReactNode }

/**
 * Brand-blue page header used by event, venue, news and organisation pages
 * (matches the homepage hero): back link, eyebrow, title, intro, fact chips and a postcard image.
 */
export function DetailHero({
  back,
  eyebrow,
  title,
  intro,
  chips = [],
  image,
  imageAlt = '',
  imageMedia,
  actions,
  tagline,
  children,
}: {
  back?: { href: string; label: string }
  tagline?: string
  children?: React.ReactNode
  eyebrow?: string[]
  title: string
  intro?: string | null
  chips?: Chip[]
  image?: string | null
  imageAlt?: string
  /** The media record behind `image`, used to show a photo credit when it has one. */
  imageMedia?: unknown
  actions?: React.ReactNode
}) {
  return (
    <section className="dhero bleed" aria-labelledby="page-title">
      <div className={`dhero__grid${image ? '' : ' dhero__grid--noimg'}`}>
        <div className="dhero__text">
          {back && (
            <Link href={back.href} className="dhero__back">
              <Icon name="arrowLeft" size={18} /> {back.label}
            </Link>
          )}
          {tagline && (
            <p className="script dhero__tagline" aria-hidden="true">
              {tagline}
            </p>
          )}
          {eyebrow && eyebrow.length > 0 && (
            <ul className="dhero__eyebrow" aria-label="Categories">
              {eyebrow.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <h1 id="page-title">{title}</h1>
          {intro && <p className="dhero__intro">{intro}</p>}
          {chips.length > 0 && (
            <ul className="dhero__chips">
              {chips.map((c, i) => (
                <li key={i}>
                  <Icon name={c.icon} size={18} />
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
          )}
          {actions && <div className="cta-row">{actions}</div>}
        </div>
        {image && (
          <div className="dhero__media">
            <figure className="dhero__postcard">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={imageAlt} width={900} height={675} />
              <PhotoCredit media={imageMedia} className="dhero__credit" />
            </figure>
          </div>
        )}
      </div>
      {children && <div className="dhero__extra">{children}</div>}
      <WaveDivider className="hero-wave" />
    </section>
  )
}
