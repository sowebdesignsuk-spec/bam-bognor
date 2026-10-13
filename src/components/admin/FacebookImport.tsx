'use client'

import { useAuth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

type Opt = { id: number; name: string; _status?: string }

const box: React.CSSProperties = { marginBottom: 24, padding: 16, border: '1px dashed var(--theme-elevation-250)', borderRadius: 8 }
const field: React.CSSProperties = { display: 'grid', gap: 4, marginBottom: 12 }
const input: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid var(--theme-elevation-250)', borderRadius: 4, background: 'var(--theme-input-bg, var(--theme-elevation-0))', color: 'var(--theme-text)', font: 'inherit' }
const hint: React.CSSProperties = { color: 'var(--theme-elevation-600)', fontSize: 13, margin: 0 }

/** Events list: "Import from Facebook" for BAM staff. Creates the event as "Waiting for review". */
export function FacebookImport() {
  const { user } = useAuth<any>()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [read, setRead] = useState<any>(null)
  const [edit, setEdit] = useState<Record<string, string>>({})
  const [venues, setVenues] = useState<Opt[]>([])
  const [orgs, setOrgs] = useState<Opt[]>([])

  useEffect(() => {
    if (!open || venues.length) return
    const get = (c: string) =>
      fetch(`/api/${c}?draft=true&limit=1000&depth=0&sort=name&select[name]=true&select[_status]=true`, { credentials: 'include' })
        .then((r) => r.json())
        .then((j) => (j.docs ?? []) as Opt[])
    get('venues').then(setVenues)
    get('organisations').then(setOrgs)
  }, [open, venues.length])

  if (!user || user.collection !== 'users') return null

  const call = async (step: 'read' | 'create') => {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/events/facebook-import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step, url, text, ...(step === 'create' ? edit : {}) }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || res.statusText)
      if (step === 'read') {
        const v = json.result.values
        setRead(json.result)
        setEdit({ title: v.title ?? '', startDate: v.startDate ?? '', startTime: v.startTime ?? '', endTime: v.endTime ?? '', venue: v.venue ?? '', organisation: v.organisation ?? '' })
      } else {
        router.push(`/admin/collections/events/${json.id}`)
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setEdit((s) => ({ ...s, [k]: e.target.value }))
  const label = (o: Opt) => `${o.name}${o._status === 'draft' ? ' (draft)' : ''}`

  if (!open) {
    return (
      <div style={{ marginBottom: 16 }}>
        <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => setOpen(true)}>
          Import from Facebook
        </button>
      </div>
    )
  }

  return (
    <section style={box} aria-labelledby="fb-import-title">
      <h3 id="fb-import-title" style={{ marginTop: 0 }}>Import an event from Facebook</h3>
      {!read ? (
        <>
          <p style={hint}>
            Paste the Facebook event link. Facebook doesn’t always let other websites read its events, so also copy the event details from the Facebook page (from the date down to the end of the
            description) and paste them below.
          </p>
          <div style={{ ...field, marginTop: 12 }}>
            <label htmlFor="fb-url"><strong>Facebook event link</strong></label>
            <input id="fb-url" style={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.facebook.com/events/…" />
          </div>
          <div style={field}>
            <label htmlFor="fb-text"><strong>Event details from Facebook</strong></label>
            <textarea id="fb-text" style={{ ...input, minHeight: 160 }} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn--style-primary btn--size-small" disabled={busy || (!url && !text)} onClick={() => call('read')}>
              {busy ? 'Reading…' : 'Read event'}
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => setOpen(false)}>Close</button>
          </div>
        </>
      ) : (
        <>
          <p style={hint}>Check these, choose the venue or organisation, then create the event. It’s saved as <strong>Waiting for review</strong> so you can check the rest before publishing.</p>
          {read.duplicate && <p style={{ color: 'var(--theme-error-500)', fontWeight: 700 }}>This Facebook event is already on the site: “{read.duplicate.title}”.</p>}
          {read.missing?.length > 0 && <p style={hint}>Couldn’t find: {read.missing.join('; ')}.</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 12 }}>
            <div style={{ ...field, gridColumn: '1 / -1' }}>
              <label htmlFor="fb-title"><strong>Event name</strong></label>
              <input id="fb-title" style={input} value={edit.title} onChange={set('title')} />
            </div>
            <div style={field}><label htmlFor="fb-date"><strong>Date</strong></label><input id="fb-date" type="date" style={input} value={edit.startDate} onChange={set('startDate')} /></div>
            <div style={field}><label htmlFor="fb-start"><strong>Starts</strong></label><input id="fb-start" type="time" style={input} value={edit.startTime} onChange={set('startTime')} /></div>
            <div style={field}><label htmlFor="fb-end"><strong>Ends</strong></label><input id="fb-end" type="time" style={input} value={edit.endTime} onChange={set('endTime')} /></div>
            <div style={field}>
              <label htmlFor="fb-venue"><strong>Venue</strong></label>
              <select id="fb-venue" style={input} value={edit.venue} onChange={set('venue')}>
                <option value="">{read.values.newVenueName ? `Not listed: ${read.values.newVenueName}` : 'None'}</option>
                {venues.map((o) => <option key={o.id} value={o.id}>{label(o)}</option>)}
              </select>
            </div>
            <div style={field}>
              <label htmlFor="fb-org"><strong>Organisation</strong></label>
              <select id="fb-org" style={input} value={edit.organisation} onChange={set('organisation')}>
                <option value="">None</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{label(o)}</option>)}
              </select>
            </div>
          </div>
          {read.values.description && (
            <details style={{ margin: '8px 0 12px' }}>
              <summary>Description we found</summary>
              <p style={{ whiteSpace: 'pre-wrap' }}>{read.values.description}</p>
            </details>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--style-primary btn--size-small" disabled={busy || !edit.title || !edit.startDate} onClick={() => call('create')}>
              {busy ? 'Creating…' : 'Create event'}
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => setRead(null)}>Back</button>
          </div>
        </>
      )}
      {error && <p role="alert" style={{ color: 'var(--theme-error-500)', marginBottom: 0 }}>{error}</p>}
    </section>
  )
}
