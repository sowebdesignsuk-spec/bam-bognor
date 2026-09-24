'use client'

import { useAuth } from '@payloadcms/ui'
import React, { useState } from 'react'

/**
 * Dashboard panel (administrators only): load or remove the demo content.
 * Uses plain buttons with inline status; no browser confirm dialogs.
 */
export function SampleContent() {
  const { user } = useAuth<any>()
  const [status, setStatus] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  if (!user || user.collection !== 'users' || !user.roles?.includes('admin')) return null

  const run = async (method: 'POST' | 'DELETE') => {
    setBusy(true)
    setStatus(method === 'POST' ? 'Loading sample content… (this can take up to a minute)' : 'Removing sample content…')
    try {
      const res = await fetch('/api/sample-content', { method, credentials: 'include' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      setStatus(
        method === 'POST'
          ? `Done: ${json.created} records and ${json.images} images added. Open the website to see them.${json.imageError ? ` Note: ${json.imageError}` : ''}`
          : `Done: ${json.deleted} sample records removed.`,
      )
    } catch (e: any) {
      setStatus(`Something went wrong: ${e.message}`)
    } finally {
      setBusy(false)
      setConfirmRemove(false)
    }
  }

  return (
    <section aria-labelledby="bam-sample" style={{ marginBottom: 32, padding: 16, border: '1px dashed var(--theme-elevation-250)', borderRadius: 8 }}>
      <h3 id="bam-sample" style={{ marginTop: 0 }}>Sample content</h3>
      <p style={{ marginTop: 0 }}>
        Fill the site with fictional venues, events, organisations and news for demonstrations. Removing it only deletes those sample
        records; anything you have added yourself is kept.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn btn--style-primary btn--size-small" style={{ margin: 0 }} disabled={busy} onClick={() => run('POST')}>
          Load sample content
        </button>
        {!confirmRemove ? (
          <button type="button" className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} disabled={busy} onClick={() => setConfirmRemove(true)}>
            Remove sample content
          </button>
        ) : (
          <>
            <span>Remove all sample records?</span>
            <button type="button" className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} disabled={busy} onClick={() => run('DELETE')}>
              Yes, remove
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} onClick={() => setConfirmRemove(false)}>
              Cancel
            </button>
          </>
        )}
      </div>
      {status && <p role="status" style={{ marginBottom: 0 }}>{status}</p>}
    </section>
  )
}
