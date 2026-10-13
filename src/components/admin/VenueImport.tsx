'use client'

import { useAuth } from '@payloadcms/ui'
import React, { useState } from 'react'

/** Dashboard panel (administrators only): import BAM's venue spreadsheet as draft venues. */
export function VenueImport() {
  const { user } = useAuth<any>()
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  if (!user || user.collection !== 'users' || !user.roles?.includes('admin')) return null

  const run = async (what: 'list' | 'photos' | 'map') => {
    setBusy(true)
    setStatus(what === 'list' ? 'Importing venues… (this can take a minute)' : what === 'map' ? 'Finding map positions…' : 'Adding photos… (this can take a minute)')
    try {
      const res = await fetch(what === 'list' ? '/api/venue-list' : what === 'map' ? '/api/venue-map' : '/api/venue-photos', { method: 'POST', credentials: 'include' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      setStatus(
        what === 'map'
          ? `Done: ${json.updated} venues placed on the map.${json.notFound.length ? ` Postcode not found for: ${json.notFound.join(', ')}.` : ''}`
          : what === 'list'
          ? `Done: ${json.created} venues added as drafts${json.skipped.length ? `, ${json.skipped.length} already there` : ''}. Review them under Venues, then publish.`
          : `Done: ${json.photos} photos added to ${json.venues} venues.${json.failed.length ? ` Couldn't fetch: ${json.failed.join('; ')}` : ''}`,
      )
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
        Venues that already exist are skipped, so it&apos;s safe to run again. The photos come from Geograph (free to use with a credit, which is shown under each photo) and are only added to venues that have none.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={() => run('list')}>
          Import venue list
        </button>
        <button type="button" className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={() => run('photos')}>
          Add free-to-use photos
        </button>
        <button type="button" className="btn btn--style-secondary btn--size-small" disabled={busy} onClick={() => run('map')}>
          Put venues on the map
        </button>
      </div>
      {status && <p role="status" style={{ marginBottom: 0 }}>{status}</p>}
    </section>
  )
}
