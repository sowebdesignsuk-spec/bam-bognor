import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'
import { DetailHero } from '@/components/DetailHero'

export const metadata: Metadata = { title: 'Apply to join BAM', robots: { index: false } }

/** Placeholder until the online application form is built (workflows phase). */
export default function ApplyPage() {
  return (
    <>
      <DetailHero
        back={{ href: '/membership', label: 'Membership' }}
        tagline="nearly there"
        title="Apply to join BAM"
        intro="Our online application form is being finished and will be open very soon."
        image="/brand/explore/membership.jpg"
      />
      <aside className="cta-band">
        <div>
          <h2>Can’t wait?</h2>
          <p>Get in touch and we’ll let you know as soon as applications open.</p>
        </div>
        <div className="cta-row">
          <Link className="button" href="/contact">Contact us</Link>
          <Link className="button button--ghost" href="/membership">Back to membership</Link>
        </div>
      </aside>
    </>
  )
}
