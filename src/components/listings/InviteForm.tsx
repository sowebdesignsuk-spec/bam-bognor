'use client'
import React, { useActionState, useState } from 'react'
import { inviteManager, type ListingFormState } from '@/lib/listingActions'

export function InviteForm({ type, id }: { type: 'venue' | 'organisation'; id: number }) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(inviteManager, {})
  const [copied, setCopied] = useState(false)
  return (
    <form action={action} className="invite-form">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <label htmlFor="invite-email">Invite a colleague by email</label>
      <div className="invite-form__row">
        <input id="invite-email" name="email" type="email" autoComplete="off" defaultValue={state.values?.email} placeholder="name@example.com" />
        <button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Invite'}</button>
      </div>
      {state.message && <p className="field-error" role="alert">{state.message}</p>}
      {state.ok && (
        <div className="invite-form__ok" role="status">
          <p>{state.ok}</p>
          {state.inviteLink && (
            <div className="invite-form__link">
              <input readOnly value={state.inviteLink} aria-label="Invitation link" onFocus={(e) => e.currentTarget.select()} />
              <button
                type="button"
                className="button--ghost"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(state.inviteLink!)
                    setCopied(true)
                  } catch {
                    setCopied(false)
                  }
                }}
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  )
}
