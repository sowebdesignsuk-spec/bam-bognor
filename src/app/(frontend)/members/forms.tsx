'use client'
import Link from 'next/link'
import React, { useActionState } from 'react'
import { FieldError, FormErrors, SpamGuard } from '@/components/forms/SpamGuard'
import { requestReset, resetPassword, signIn, updateProfile, type FormState } from './actions'

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {})
  return (
    <form action={action} className="bam-form auth-card" noValidate>
      <h2>Sign in</h2>
      <FormErrors message={state.message} />
      <input type="hidden" name="next" value={next || '/members'} />
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      <p className="bam-form__hint">
        <Link href="/members/forgot-password">Forgotten your password?</Link>
      </p>
    </form>
  )
}

export function ForgotForm({ siteKey }: { siteKey?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestReset, {})
  if (state.ok) return <p className="form-success" role="status">{state.ok}</p>
  return (
    <form action={action} className="bam-form auth-card" noValidate>
      <h2>Reset your password</h2>
      <FormErrors message={state.message} />
      <p className="bam-form__hint">Enter the email address you use for BAM and we’ll send you a link to choose a new password.</p>
      <label>
        Email address
        <input name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required />
      </label>
      <SpamGuard siteKey={siteKey} />
      <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send me a reset link'}</button>
    </form>
  )
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, {})
  const err = state.fieldErrors
  return (
    <form action={action} className="bam-form auth-card" noValidate>
      <h2>Choose your password</h2>
      <FormErrors message={state.message} fieldErrors={err} />
      <input type="hidden" name="token" value={token} />
      <label id="f-password">
        New password
        <span className="bam-form__hint">At least 10 characters. A few random words works well.</span>
        <input name="password" type="password" autoComplete="new-password" minLength={10} required aria-invalid={err?.password ? true : undefined} />
        <FieldError name="password" errors={err} />
      </label>
      <label id="f-confirm">
        Type it again
        <input name="confirm" type="password" autoComplete="new-password" required aria-invalid={err?.confirm ? true : undefined} />
        <FieldError name="confirm" errors={err} />
      </label>
      <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save password and sign in'}</button>
      {state.message && !err && (
        <p className="bam-form__hint">
          <Link href="/members/forgot-password">Send me a new link</Link>
        </p>
      )}
    </form>
  )
}

export function ProfileForm({ initial, canList }: { initial: Record<string, string | boolean>; canList: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, {})
  const v = { ...initial, ...(state.values ?? {}) } as Record<string, any>
  const err = state.fieldErrors
  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />
      {state.ok && <p className="form-success" role="status">{state.ok}</p>}
      <fieldset className="bam-form__section">
        <legend>Your details</legend>
        <div className="bam-form__grid">
          <label id="f-name">
            Name <span className="req">required</span>
            <input name="name" defaultValue={v.name} autoComplete="name" aria-invalid={err?.name ? true : undefined} />
            <FieldError name="name" errors={err} />
          </label>
          <label>
            Email address
            <input value={String(initial.email ?? '')} readOnly disabled />
            <span className="bam-form__hint">To change your email, contact BAM.</span>
          </label>
          <label>Phone<input name="phone" type="tel" defaultValue={v.phone} autoComplete="tel" /></label>
          <label>Town or area<input name="location" defaultValue={v.location} /></label>
          <label>Website or social media<input name="website" type="url" defaultValue={v.website} placeholder="https://" /></label>
          <label>What kind of work or activity?<input name="practiceType" defaultValue={v.practiceType} /></label>
        </div>
        <label>About your practice<textarea name="practiceDescription" rows={4} defaultValue={v.practiceDescription} /></label>
        <div className="bam-form__grid">
          <label>Interests<textarea name="areasOfInterest" rows={3} defaultValue={v.areasOfInterest} /></label>
          <label>Skills or experience<textarea name="skills" rows={3} defaultValue={v.skills} /></label>
        </div>
        {canList && (
          <label className="check">
            <input type="checkbox" name="showInDirectory" defaultChecked={Boolean(v.showInDirectory)} />
            <span>Show me in the BAM member directory</span>
          </label>
        )}
      </fieldset>
      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button>
        <Link href="/members">Back to my dashboard</Link>
      </div>
    </form>
  )
}
