'use client'

import { useAuth } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

type Status = { mode: 'resend' | 'smtp' | 'none'; from?: string; sendAllTo?: string; routing: Record<string, string | undefined>; you?: string }

const box: React.CSSProperties = { padding: 16, borderRadius: 12, border: '1px solid var(--theme-elevation-150)', background: 'var(--theme-elevation-50)', marginBottom: 24 }

/** Site settings: shows how the website sends email and lets staff send a test. */
export function EmailCheck() {
  const { user } = useAuth<any>()
  const [status, setStatus] = useState<Status | null>(null)
  const [to, setTo] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/email-status', { credentials: 'include' })
      .then((r) => r.json())
      .then((s) => {
        setStatus(s)
        setTo(s.you || '')
      })
      .catch(() => {})
  }, [])

  if (!user || user.collection !== 'users' || !status) return null

  const send = async () => {
    setBusy(true)
    setMsg(null)
    try {
      const res = await fetch('/api/email-test', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to }) })
      const j = await res.json()
      setMsg(res.ok ? { ok: true, text: `Sent to ${j.to}. Check the inbox (and the spam folder) in a minute.` } : { ok: false, text: j.error })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={box}>
      <strong style={{ fontSize: '1.05rem' }}>How the website sends email</strong>
      {status.mode === 'none' ? (
        <p style={{ margin: '6px 0 0' }}>
          <span className="bam-pill bam-pill--warn">Not set up</span> Emails aren’t being sent yet (no Gmail or Resend details have been added in Vercel), so
          nobody receives notifications.
        </p>
      ) : (
        <p style={{ margin: '6px 0 0' }}>
          <span className="bam-pill bam-pill--ok">Working</span> Sending from <strong>{status.from}</strong> using {status.mode === 'smtp' ? 'a Gmail account' : 'Resend (your own domain)'}.
          {status.sendAllTo && (
            <>
              {' '}
              <span className="bam-pill bam-pill--info">Test mode</span> every email goes to <strong>{status.sendAllTo}</strong> instead of the real person.
            </>
          )}
        </p>
      )}
      {!status.routing.info && !status.routing.events && !status.routing.membership && (
        <p style={{ margin: '8px 0 0' }}>Add at least one address below so BAM is told about new applications, events and messages.</p>
      )}
      {status.mode !== 'none' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
          <label htmlFor="bam-test-to" className="visually-hidden">Send a test email to</label>
          <input id="bam-test-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid var(--theme-elevation-250)', minWidth: 260, font: 'inherit', background: 'var(--theme-input-bg)', color: 'var(--theme-text)' }} />
          <button type="button" className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} disabled={busy || !to} onClick={send}>
            {busy ? 'Sending…' : 'Send a test email'}
          </button>
        </div>
      )}
      {msg && (
        <p role="status" style={{ margin: '8px 0 0', fontWeight: 700, color: msg.ok ? 'var(--theme-success-600, #14532d)' : 'var(--theme-error-500)' }}>
          {msg.text}
        </p>
      )}
    </div>
  )
}
