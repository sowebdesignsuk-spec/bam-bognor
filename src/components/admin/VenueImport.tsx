'use client'

import { useAuth } from '@payloadcms/ui'
import React, { useState } from 'react'

/** Dashboard panel (administrators only): import BAM's venue spreadsheet as draft venues. */
export function VenueImport() {
  const { user } = useAuth<any>()
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user || user.collection !== 'users' || !user.roles?.includes('admin')) return null

  const run = async () => {
    setBusy(true)
    setStatus('Importing venues… (this can take a minute)')
    try {
      const res = await fetch('/api/venue-list', { method: 'POST', credentials: 'include' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      setStatus(`Done: ${json.created} venues added as drafts${json.skipped.length ? `, ${json.skipped.length} already there` : ''}. Review them under Venues, then publish.`)
    } catch (e: any) {
      setStatus(`Something went wrong: ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="bam-venue-import" style={{ marginBottom: 32, padding: 16, border: '1px dashed var(--theme-elevation-250)', borderRadius: 8 }}>
      <h3 id="bam-venue-import" style={{ marginTop: 0 }}>Venue list</h3>
      <p style={{ marginTop: 0 }}>
        Add the venues from BAM&apos;s spreadsheet (with addresses and details found online) as drafts. Nothing goes live until you publish each one.
        Venues that already exist are skipped, so it&apos;s safe to run again.
      </p>
      <button type="button" className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={run}>
        Import venue list
      </button>
      {status && <p role="status" style={{ marginBottom: 0 }}>{status}</p>}
    </section>
  )
}
