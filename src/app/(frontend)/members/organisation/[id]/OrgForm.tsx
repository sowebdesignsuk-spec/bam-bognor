'use client'
import Link from 'next/link'
import React, { useActionState, useState } from 'react'
import { FieldError, FormErrors } from '@/components/forms/SpamGuard'
import { saveOrganisation, type OrgFormState } from './actions'

const PLATFORMS = ['Facebook', 'Instagram', 'X / Twitter', 'TikTok', 'YouTube', 'LinkedIn', 'Bandcamp', 'SoundCloud', 'Spotify', 'Other']

export type OrgInitial = {
  id: number
  name: string
  shortDescription: string
  about: string
  activities: string
  contactName: string
  contactEmail: string
  contactPhone: string
  website: string
  types: string[]
  socials: { platform: string; url: string }[]
  logoUrl?: string | null
}

export function OrgForm({ initial, types }: { initial: OrgInitial; types: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState<OrgFormState, FormData>(saveOrganisation, {})
  const v = { ...initial, ...(state.values ?? {}) } as any
  const err = state.fieldErrors
  const [preview, setPreview] = useState<string | null>(null)
  const socials: { platform: string; url: string }[] = [...(v.socials ?? []), ...Array(5).fill({ platform: 'Facebook', url: '' })].slice(0, 5)
  const inv = (k: string) => (err?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})

  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />
      {state.ok && <p className="form-success" role="status">{state.ok}</p>}
      <input type="hidden" name="id" value={initial.id} />

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">1</span> About your organisation</legend>
        <label id="f-name">
          Name <span className="req">required</span>
          <input name="name" defaultValue={v.name} {...inv('name')} />
          <FieldError name="name" errors={err} />
        </label>
        <label>
          Short description
          <span className="bam-form__hint">One or two sentences for the directory listing (up to 300 characters).</span>
          <textarea name="shortDescription" rows={2} maxLength={300} defaultValue={v.shortDescription} />
        </label>
        <label>
          About us
          <span className="bam-form__hint">The full description on your organisation’s page. Leave a blank line between paragraphs.</span>
          <textarea name="about" rows={7} defaultValue={v.about} />
        </label>
        <label>
          What you do
          <span className="bam-form__hint">For example rehearsals, workshops, performances, exhibitions.</span>
          <textarea name="activities" rows={3} defaultValue={v.activities} />
        </label>
        {types.length > 0 && (
          <fieldset className="choice-group">
            <legend>Type of organisation</legend>
            <div className="chips">
              {types.map((t) => (
                <label key={t.id} className="chip-check">
                  <input type="checkbox" name="types" value={t.id} defaultChecked={(v.types ?? []).includes(String(t.id))} />
                  <span>{t.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">2</span> Logo</legend>
        <div className="logo-edit">
          {(preview || v.logoUrl) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="logo-edit__img" src={preview || v.logoUrl} alt="" />
          )}
          <label id="f-logo">
            {v.logoUrl ? 'Replace logo' : 'Upload a logo'} <span className="opt">optional</span>
            <span className="bam-form__hint">A square image works best. JPG, PNG or WebP.</span>
            <input name="logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null) }} {...inv('logo')} />
            <FieldError name="logo" errors={err} />
          </label>
        </div>
        <label>
          Describe the logo <span className="opt">optional</span>
          <input name="logoAlt" defaultValue={v.logoAlt} placeholder={`${v.name || 'Organisation'} logo`} />
        </label>
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">3</span> Contact details</legend>
        <p className="bam-form__hint">These are shown on your public page, so use details you’re happy to share.</p>
        <div className="bam-form__grid">
          <label>Contact name<input name="contactName" defaultValue={v.contactName} /></label>
          <label id="f-contactEmail">
            Email
            <input name="contactEmail" type="email" defaultValue={v.contactEmail} {...inv('contactEmail')} />
            <FieldError name="contactEmail" errors={err} />
          </label>
          <label>Phone<input name="contactPhone" type="tel" defaultValue={v.contactPhone} /></label>
          <label id="f-website">
            Website
            <input name="website" type="url" defaultValue={v.website} placeholder="https://" {...inv('website')} />
            <FieldError name="website" errors={err} />
          </label>
        </div>
        <fieldset className="choice-group">
          <legend>Social media <span className="opt">up to 5</span></legend>
          <div className="social-rows">
            {socials.map((s, i) => (
              <div key={i} className="social-row" id={`f-socialUrl${i}`}>
                <select name={`socialPlatform${i}`} defaultValue={s.platform} aria-label={`Social link ${i + 1} platform`}>
                  {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <input name={`socialUrl${i}`} type="url" defaultValue={s.url} placeholder="https://" aria-label={`Social link ${i + 1} address`} {...inv(`socialUrl${i}`)} />
                <FieldError name={`socialUrl${i}`} errors={err} />
              </div>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send changes to BAM'}</button>
        <Link href="/members">Back to my dashboard</Link>
        <p className="bam-form__hint">A BAM editor checks changes before they appear on the website.</p>
      </div>
    </form>
  )
}
