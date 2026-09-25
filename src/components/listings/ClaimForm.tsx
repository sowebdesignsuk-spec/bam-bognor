'use client'
import React, { useActionState } from 'react'
import { submitClaim, type ListingFormState } from '@/lib/listingActions'
import { FieldError, FormErrors, SpamGuard } from '../forms/SpamGuard'
import { AccountFields } from './AccountFields'

export function ClaimForm({ type, id, name, signedIn, siteKey }: { type: 'venue' | 'organisation'; id: number; name: string; signedIn: boolean; siteKey?: string }) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(submitClaim, {})
  const v = state.values ?? {}
  const err = state.fieldErrors
  const n = signedIn ? 1 : 2
  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      {!signedIn && <AccountFields values={v} errors={err} next={`/claim/${type}/${id}`} />}
      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">{n}</span> About you and {name}</legend>
        <label id="f-role">
          Your role <span className="req">required</span>
          <input name="role" defaultValue={v.role} placeholder={type === 'venue' ? 'e.g. venue manager, owner, booking secretary' : 'e.g. chair, secretary, director'} aria-invalid={err?.role ? true : undefined} />
          <FieldError name="role" errors={err} />
        </label>
        <label>
          Anything that helps us check <span className="opt">optional</span>
          <span className="bam-form__hint">For example your work email, a phone number we can call, or a link that shows your role.</span>
          <textarea name="note" rows={3} defaultValue={v.note} />
        </label>
        <label className="check" id="f-confirm">
          <input type="checkbox" name="confirm" defaultChecked={v.confirm === 'on'} aria-invalid={err?.confirm ? true : undefined} />
          <span>I confirm I’m allowed to manage the listing for {name}.</span>
        </label>
        <FieldError name="confirm" errors={err} />
      </fieldset>
      <SpamGuard siteKey={siteKey} />
      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send my claim'}</button>
        <p className="bam-form__hint">A BAM volunteer checks every claim, usually within a few days.</p>
      </div>
    </form>
  )
}
