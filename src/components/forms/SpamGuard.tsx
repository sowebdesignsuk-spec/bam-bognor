'use client'
import Script from 'next/script'
import React, { useEffect, useState } from 'react'

/** Honeypot + fill-time stamp + Cloudflare Turnstile (only when a site key is configured). */
export function SpamGuard({ siteKey }: { siteKey?: string }) {
  const [started, setStarted] = useState('')
  useEffect(() => setStarted(String(Date.now())), [])
  return (
    <>
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>
          Leave this empty
          <input type="text" name="website_url" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="form_started" value={started} />
      {siteKey ? (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile" data-sitekey={siteKey} data-theme="auto" />
        </>
      ) : null}
    </>
  )
}

/** Error summary at the top of a form, focused when it appears so screen reader users hear it. */
export function FormErrors({ message, fieldErrors }: { message?: string | null; fieldErrors?: Record<string, string> }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const list = Object.entries(fieldErrors ?? {})
  useEffect(() => {
    if (message || list.length) ref.current?.focus()
  }, [message, list.length])
  if (!message && !list.length) return null
  return (
    <div className="form-errors" role="alert" tabIndex={-1} ref={ref}>
      <h2>{message || 'Please check the form'}</h2>
      {list.length > 0 && (
        <ul>
          {list.map(([field, msg]) => (
            <li key={field}>
              <a href={`#f-${field}`}>{msg}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function FieldError({ name, errors }: { name: string; errors?: Record<string, string> }) {
  const msg = errors?.[name]
  return msg ? (
    <span className="field-error" id={`e-${name}`}>
      {msg}
    </span>
  ) : null
}
