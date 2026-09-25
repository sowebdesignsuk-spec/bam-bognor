import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import React from 'react'
import type { Page } from '@/payload-types'
import { mediaUrl } from '@/lib/site'
import { turnstileSiteKey } from '@/lib/spam'
import { SiteForm } from './forms/SiteForm'
import { DonationSection } from './donations/DonationSection'
import { WaveUnderline } from './Wave'

type Block = NonNullable<Page['layout']>[number]
type Btn = { label: string; url: string; style?: string | null; id?: string | null }

const isExternal = (url: string) => /^https?:\/\//i.test(url)

export function Buttons({ items }: { items?: Btn[] | null }) {
  if (!items?.length) return null
  return (
    <div className="cta-row">
      {items.map((b, i) => {
        const cls = `button${b.style === 'ghost' ? ' button--ghost' : ''}`
        return isExternal(b.url) ? (
          <a key={b.id ?? i} className={cls} href={b.url} rel="noopener">{b.label}</a>
        ) : (
          <Link key={b.id ?? i} className={cls} href={b.url}>{b.label}</Link>
        )
      })}
    </div>
  )
}

const Heading = ({ text }: { text?: string | null }) =>
  text ? (
    <div className="section__head">
      <h2>{text}<WaveUnderline className="underline" /></h2>
    </div>
  ) : null

function imageAlt(img: unknown) {
  return img && typeof img === 'object' ? ((img as any).alt ?? '') : ''
}

export function Blocks({ blocks }: { blocks?: Page['layout'] }) {
  if (!blocks?.length) return null
  return (
    <>
      {blocks.map((b: Block, i) => {
        const key = b.id ?? i
        switch (b.blockType) {
          case 'text':
            return (
              <section key={key} className="section block-text">
                <Heading text={b.heading} />
                <div className="prose"><RichText data={b.body as any} /></div>
              </section>
            )
          case 'textImage': {
            const src = mediaUrl(b.image, 'hero') ?? mediaUrl(b.image)
            return (
              <section key={key} className={`section block-split${b.imageSide === 'left' ? ' block-split--left' : ''}`}>
                <div className="block-split__text">
                  {b.heading && <h2>{b.heading}<WaveUnderline className="underline" /></h2>}
                  <div className="prose"><RichText data={b.body as any} /></div>
                  <Buttons items={b.buttons as Btn[]} />
                </div>
                {src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="block-split__img" src={src} alt={imageAlt(b.image)} loading="lazy" />
                )}
              </section>
            )
          }
          case 'cards':
            return (
              <section key={key} className="section">
                <Heading text={b.heading} />
                {b.intro && <p className="lede block-intro">{b.intro}</p>}
                <ul className="block-cards">
                  {(b.cards ?? []).map((c, j) => {
                    const src = mediaUrl(c.image, 'card')
                    return (
                      <li key={c.id ?? j} className="card">
                        {src && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img className="card__img" src={src} alt={imageAlt(c.image)} loading="lazy" />
                        )}
                        <div className="card__body">
                          <h3 className="card__title">
                            {c.linkUrl ? (isExternal(c.linkUrl) ? <a href={c.linkUrl}>{c.title}</a> : <Link href={c.linkUrl}>{c.title}</Link>) : c.title}
                          </h3>
                          {c.text && <p className="card__meta">{c.text}</p>}
                          {c.linkUrl && c.linkLabel && <span className="block-cards__more">{c.linkLabel} →</span>}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          case 'cta':
            return (
              <aside key={key} className="cta-band">
                <div>
                  <h2>{b.heading}</h2>
                  {b.text && <p>{b.text}</p>}
                </div>
                <Buttons items={b.buttons as Btn[]} />
              </aside>
            )
          case 'quote':
            return (
              <figure key={key} className="section block-quote">
                <blockquote>“{b.quote}”</blockquote>
                {b.person && (
                  <figcaption>
                    <strong>{b.person}</strong>
                    {b.role && <span>{b.role}</span>}
                  </figcaption>
                )}
              </figure>
            )
          case 'image': {
            const src = mediaUrl(b.image, 'hero') ?? mediaUrl(b.image)
            if (!src) return null
            return (
              <figure key={key} className={`section block-image${b.size === 'narrow' ? ' block-image--narrow' : ''}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={imageAlt(b.image)} loading="lazy" />
                {b.caption && <figcaption>{b.caption}</figcaption>}
              </figure>
            )
          }
          case 'form': {
            const form = b.form && typeof b.form === 'object' ? (b.form as any) : null
            if (!form) return null
            return (
              <section key={key} className="section block-form" id="form">
                <Heading text={b.heading} />
                {b.intro && <p className="lede">{b.intro}</p>}
                <SiteForm form={form} siteKey={turnstileSiteKey()} />
              </section>
            )
          }
          case 'donation':
            return <DonationSection key={key} heading={b.heading} intro={b.intro} showProgress={b.showProgress} showWall={b.showWall} />
          default:
            return null
        }
      })}
    </>
  )
}
