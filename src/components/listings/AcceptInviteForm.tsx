'use client'
import React, { useActionState } from 'react'
import { acceptInvite, type ListingFormState } from '@/lib/listingActions'
import { FormErrors } from '../forms/SpamGuard'
import { AccountFields } from './AccountFields'

export function AcceptInviteForm({ token, signedIn, email }: { token: string; signedIn: boolean; email?: string }) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(acceptInvite, {})
  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={state.fieldErrors} />
      <input type="hidden" name="token" value={token} />
      {!signedIn && <AccountFields values={state.values} errors={state.fieldErrors} next={`/members/invite/${token}`} email={email} />}
      <div className="bam-form__submit">
        <button type="submit" disabled={pending}>{pending ? 'Joining…' : 'Accept invitation'}</button>
      </div>
    </form>
  )
}
