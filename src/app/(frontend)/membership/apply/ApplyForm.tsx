'use client'
import Link from 'next/link'
import React, { useActionState, useState } from 'react'
import { FieldError, FormErrors, SpamGuard } from '@/components/forms/SpamGuard'
import { submitApplication, type ApplyState } from './actions'

export type TierOption = {
  slug: string
  name: string
  price: string
  description?: string | null
  concession: boolean
  organisation: boolean
  venue?: boolean
  highlight?: string | null
}

export function ApplyForm({ tiers, initialTier, siteKey }: { tiers: TierOption[]; initialTier?: string; siteKey?: string }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(submitApplication, {})
  const v = state.values ?? {}
  const err = state.fieldErrors
  const [tier, setTier] = useState(v.tier || initialTier || tiers.find((t) => t.highlight)?.slug || tiers[0]?.slug || '')
  const current = tiers.find((t) => t.slug === tier)
  const inv = (k: string) => (err?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})

  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />

      <fieldset className="bam-form__section" id="f-tier">
        <legend><span className="bam-form__step">1</span> Choose your membership</legend>
        <FieldError name="tier" errors={err} />
        <div className="tier-picker">
          {tiers.map((t) => (
            <label key={t.slug} className={`tier-option${tier === t.slug ? ' is-selected' : ''}`}>
              <input type="radio" name="tier" value={t.slug} checked={tier === t.slug} onChange={() => setTier(t.slug)} />
              <span className="tier-option__top">
                <strong>{t.name}</strong>
                <span className="tier-option__price">{t.price}</span>
              </span>
              {t.description && <span className="tier-option__desc">{t.description}</span>}
              {t.highlight && <span className="tier-option__badge">{t.highlight}</span>}
            </label>
          ))}
        </div>
        <p className="bam-form__hint">
          Not sure? <Link href="/membership">Compare what each membership includes</Link>. Paid memberships are only charged once we approve your application.
        </p>
        {current?.concession && (
          <div className="bam-form__callout" id="f-concessionDeclared">
            <label className="check">
              <input type="checkbox" name="concessionDeclared" defaultChecked={v.concessionDeclared === 'on'} {...inv('concessionDeclared')} />
              <span>I confirm I qualify for the concession rate (I&apos;m a student, over 65 or unwaged). No proof is needed.</span>
            </label>
            <FieldError name="concessionDeclared" errors={err} />
          </div>
        )}
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">2</span> About you</legend>
        <div className="bam-form__grid">
          <label id="f-name">
            Your name <span className="req">required</span>
            <input name="name" autoComplete="name" defaultValue={v.name} required {...inv('name')} />
            <FieldError name="name" errors={err} />
          </label>
          <label id="f-email">
            Email address <span className="req">required</span>
            <input name="email" type="email" autoComplete="email" defaultValue={v.email} required {...inv('email')} />
            <FieldError name="email" errors={err} />
          </label>
          {current?.venue ? (
            <>
              <label id="f-venueName">
                Venue name <span className="req">required</span>
                <input name="venueName" autoComplete="organization" defaultValue={v.venueName} {...inv('venueName')} />
                <FieldError name="venueName" errors={err} />
              </label>
              <label id="f-venueAddress">
                Venue address <span className="req">required</span>
                <input name="venueAddress" autoComplete="street-address" defaultValue={v.venueAddress} {...inv('venueAddress')} />
                <FieldError name="venueAddress" errors={err} />
              </label>
              <label>
                Venue postcode <span className="opt">optional</span>
                <input name="venuePostcode" autoComplete="postal-code" defaultValue={v.venuePostcode} />
              </label>
            </>
          ) : (
            <label id="f-organisationName">
              Organisation or group {current?.organisation ? <span className="req">required</span> : <span className="opt">if you have one</span>}
              <input name="organisationName" autoComplete="organization" defaultValue={v.organisationName} {...inv('organisationName')} />
              <FieldError name="organisationName" errors={err} />
            </label>
          )}
          <label>
            Phone <span className="opt">optional</span>
            <input name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} />
          </label>
          <label>
            Town or area <span className="opt">optional</span>
            <input name="location" autoComplete="address-level2" defaultValue={v.location} placeholder="e.g. Felpham" />
          </label>
          <label>
            Website or social media <span className="opt">optional</span>
            <input name="website" type="url" inputMode="url" defaultValue={v.website} placeholder="https://" />
          </label>
        </div>
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">3</span> What you do</legend>
        <label id="f-practiceType">
          What kind of work or activity? <span className="req">required</span>
          <input name="practiceType" defaultValue={v.practiceType} placeholder="e.g. musician, painter, choir, theatre group, venue" {...inv('practiceType')} />
          <FieldError name="practiceType" errors={err} />
        </label>
        <label id="f-practiceDescription">
          Tell us about it <span className="req">required</span>
          <span className="bam-form__hint">A few sentences is plenty: what you do, where, and who for.</span>
          <textarea name="practiceDescription" rows={5} defaultValue={v.practiceDescription} {...inv('practiceDescription')} />
          <FieldError name="practiceDescription" errors={err} />
        </label>
        <div className="bam-form__grid">
          <label>
            What are you interested in? <span className="opt">optional</span>
            <textarea name="areasOfInterest" rows={3} defaultValue={v.areasOfInterest} placeholder="e.g. collaborating, performing, volunteering" />
          </label>
          <label>
            Skills or experience to share <span className="opt">optional</span>
            <textarea name="skills" rows={3} defaultValue={v.skills} />
          </label>
        </div>
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">4</span> Keeping in touch</legend>
        <label className="check" id="f-privacyConsent">
          <input type="checkbox" name="privacyConsent" defaultChecked={v.privacyConsent === 'on'} {...inv('privacyConsent')} />
          <span>
            I agree to BAM storing these details to process my application, as explained in the <Link href="/privacy">privacy policy</Link>. <span className="req">required</span>
          </span>
        </label>
        <FieldError name="privacyConsent" errors={err} />
        <label className="check">
          <input type="checkbox" name="newsletterOptIn" defaultChecked={v.newsletterOptIn === 'on'} />
          <span>Send me the BAM newsletter. You can unsubscribe at any time.</span>
        </label>
      </fieldset>

      <SpamGuard siteKey={siteKey} />
      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send my application'}</button>
        <p className="bam-form__hint">A BAM volunteer reviews every application, usually within a week.</p>
      </div>
    </form>
  )
}
