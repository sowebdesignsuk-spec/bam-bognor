'use client'
import Link from 'next/link'
import React from 'react'
import { FieldError } from '../forms/SpamGuard'

/** "Create your free account" fields, shown to people who aren't signed in. */
export function AccountFields({ values, errors, next, email }: { values?: Record<string, any>; errors?: Record<string, string>; next: string; email?: string }) {
  const inv = (k: string) => (errors?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})
  return (
    <fieldset className="bam-form__section">
      <legend><span className="bam-form__step">1</span> Create your free account</legend>
      <p className="bam-form__hint">
        Already have a BAM account? <Link href={`/members?next=${encodeURIComponent(next)}`}>Sign in first</Link>.
      </p>
      <div className="bam-form__grid">
        <label id="f-accountName">
          Your name <span className="req">required</span>
          <input name="accountName" autoComplete="name" defaultValue={values?.accountName} {...inv('accountName')} />
          <FieldError name="accountName" errors={errors} />
        </label>
        <label id="f-accountEmail">
          Email address <span className="req">required</span>
          <input name="accountEmail" type="email" autoComplete="email" defaultValue={values?.accountEmail ?? email} {...inv('accountEmail')} />
          <FieldError name="accountEmail" errors={errors} />
        </label>
        <label id="f-accountPassword">
          Choose a password <span className="req">required</span>
          <span className="bam-form__hint">At least 10 characters. A few random words works well.</span>
          <input name="accountPassword" type="password" autoComplete="new-password" minLength={10} {...inv('accountPassword')} />
          <FieldError name="accountPassword" errors={errors} />
        </label>
      </div>
    </fieldset>
  )
}
