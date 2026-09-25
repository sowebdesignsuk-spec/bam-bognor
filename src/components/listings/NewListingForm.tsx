'use client'
import React, { useActionState } from 'react'
import { submitNewListing, type ListingFormState } from '@/lib/listingActions'
import { FieldError, FormErrors, SpamGuard } from '../forms/SpamGuard'
import { AccountFields } from './AccountFields'

export function NewListingForm({ type, types, signedIn, siteKey }: { type: 'venue' | 'organisation'; types: { id: number; name: string }[]; signedIn: boolean; siteKey?: string }) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(submitNewListing, {})
  const v = state.values ?? {}
  const err = state.fieldErrors
  const inv = (k: string) => (err?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})
  const label = type === 'venue' ? 'venue' : 'organisation'
  const n = signedIn ? 0 : 1
  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />
      <input type="hidden" name="type" value={type} />
      {!signedIn && <AccountFields values={v} errors={err} next={`/members/listings/new?type=${type}`} />}
      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">{n + 1}</span> About the {label}</legend>
        <label id="f-name">
          Name <span className="req">required</span>
          <input name="name" defaultValue={v.name} {...inv('name')} />
          <FieldError name="name" errors={err} />
        </label>
        {type === 'venue' ? (
          <div className="bam-form__grid">
            <label id="f-line1">
              Address <span className="req">required</span>
              <input name="line1" autoComplete="address-line1" defaultValue={v.line1} {...inv('line1')} />
              <FieldError name="line1" errors={err} />
            </label>
            <label>Postcode<input name="postcode" autoComplete="postal-code" defaultValue={v.postcode} /></label>
            <label>Area<input name="area" defaultValue={v.area} placeholder="e.g. Town Centre, Felpham" /></label>
          </div>
        ) : (
          <label>
            Short description
            <textarea name="shortDescription" rows={2} maxLength={300} defaultValue={v.shortDescription} />
          </label>
        )}
        <label id="f-website">
          Website <span className="opt">optional</span>
          <input name="website" type="url" defaultValue={v.website} placeholder="https://" {...inv('website')} />
          <FieldError name="website" errors={err} />
        </label>
        {types.length > 0 && (
          <fieldset className="choice-group">
            <legend>Type of {label}</legend>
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
        <p className="bam-form__hint">You can add photos, contact details and everything else once it’s created.</p>
      </fieldset>
      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">{n + 2}</span> Your role</legend>
        <label id="f-role">
          Your role <span className="req">required</span>
          <input name="role" defaultValue={v.role} placeholder={type === 'venue' ? 'e.g. venue manager, owner' : 'e.g. chair, secretary'} {...inv('role')} />
          <FieldError name="role" errors={err} />
        </label>
        <label>
          Anything that helps us check <span className="opt">optional</span>
          <textarea name="note" rows={2} defaultValue={v.note} />
        </label>
      </fieldset>
      <SpamGuard siteKey={siteKey} />
      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : `Add my ${label}`}</button>
        <p className="bam-form__hint">It will appear in the directory once a BAM volunteer has checked it.</p>
      </div>
    </form>
  )
}
