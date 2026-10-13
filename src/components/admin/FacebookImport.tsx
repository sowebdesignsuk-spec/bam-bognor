'use client'

import { useAuth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

type Opt = { id: number; name: string; _status?: string }

const box: React.CSSProperties = { marginBottom: 24, padding: 16, border: '1px dashed var(--theme-elevation-250)', borderRadius: 8 }
const field: React.CSSProperties = { display: 'grid', gap: 4, marginBottom: 12 }
const input: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid var(--theme-elevation-250)', borderRadius: 4, background: 'var(--theme-input-bg, var(--theme-elevation-0))', color: 'var(--theme-text)', font: 'inherit' }
const hint: React.CSSProperties = { color: 'var(--theme-elevation-600)', fontSize: 13, margin: 0 }
const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 12 }
const full: React.CSSProperties = { ...field, gridColumn: '1 / -1' }

/** Events list: "Import from Facebook" for BAM staff. */
export function FacebookImport() {
  const { user } = useAuth<any>()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [showText, setShowText] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [read, setRead] = useState<any>(null)
  const [edit, setEdit] = useState<Record<string, any>>({})
  const [venues, setVenues] = useState<Opt[]>([])
  const [orgs, setOrgs] = useState<Opt[]>([])
  const [saved, setSaved] = useState<{ id: number; note: string } | null>(null)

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

  const post = async (body: Record<string, any>) => {
    const res = await fetch('/api/events/facebook-import', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error || res.statusText)
    return json
  }

  const getDetails = async () => {
    setBusy(true)
    setError('')
    try {
      const { result } = await post({ step: 'read', url, text })
      const v = result.values
      if (!v.title && !v.startDate) {
        setShowText(true)
        throw new Error(
          text.trim()
            ? 'We couldn’t read the event from that text. Check it includes the date and the event name.'
            : 'Facebook didn’t share this event’s details (it may be private, or Facebook asked for a log-in). Copy the event details from Facebook and paste them in the box below.',
        )
      }
      setRead(result)
      setEdit({
        title: v.title ?? '',
        startDate: v.startDate ?? '',
        startTime: v.startTime ?? '',
        endTime: v.endTime ?? '',
        venue: v.venue ?? '',
        organisation: v.organisation ?? '',
        newVenueName: v.newVenueName ?? '',
        newVenueAddress: v.newVenueAddress ?? '',
        priceText: v.isFree === 'on' ? '' : v.priceText ?? '',
        bookingUrl: v.bookingUrl ?? '',
        description: v.description ?? '',
        imageUrl: result.imageUrl ?? '',
        existing: result.duplicate?.id ?? '',
        replaceImage: false,
        publish: false,
      })
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const create = async () => {
    setBusy(true)
    setError('')
    try {
      const json = await post({ step: 'create', url, text, ...edit })
      if (json.imageNote) {
        setSaved({ id: json.id, note: json.imageNote })
        setBusy(false)
        return
      }
      router.push(`/admin/collections/events/${json.id}`)
    } catch (e: any) {
      setError(e.message)
      setBusy(false)
    }
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setEdit((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }))
  const label = (o: Opt) => `${o.name}${o._status === 'draft' ? ' (draft)' : ''}`
  const reset = () => {
    setRead(null)
    setError('')
  }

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
          <div style={{ ...field, marginTop: 12 }}>
            <label htmlFor="fb-url"><strong>Facebook event link</strong></label>
            <input id="fb-url" style={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.facebook.com/events/…" />
            <p style={hint}>Open the event on Facebook and copy the address from the browser bar, or use Share → Copy link. Public events usually come through in full.</p>
          </div>
          {showText ? (
            <div style={field}>
              <label htmlFor="fb-text"><strong>Event details from Facebook</strong></label>
              <p style={hint}>On the event page, click See more, then select everything from the date down to the end of the description, copy it and paste it here.</p>
              <textarea id="fb-text" style={{ ...input, minHeight: 160 }} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
          ) : (
            <p style={{ ...hint, marginBottom: 12 }}>
              <button type="button" className="btn btn--style-none" style={{ textDecoration: 'underline', padding: 0, margin: 0 }} onClick={() => setShowText(true)}>
                Or paste the event text instead
              </button>
            </p>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn--style-primary btn--size-small" disabled={busy || (!url && !text)} onClick={getDetails}>
              {busy ? 'Getting the event…' : 'Get event details'}
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-small" onClick={() => setOpen(false)}>Close</button>
          </div>
        </>
      ) : (
        <>
          <p style={hint}>
            {read.fromFacebook ? <>Got {read.fromFacebook} details straight from Facebook. </> : null}
            Check everything, choose the venue or organisation, then create the event.
            {read.missing?.length > 0 && <> Couldn’t find: {read.missing.join('; ')}.</>}
          </p>
          {read.duplicate && (
            <p style={{ color: 'var(--theme-warning-650, var(--theme-error-500))', fontWeight: 700, marginBottom: 0 }}>
              This Facebook event is already on the site: “{read.duplicate.title}”.{' '}
              <label style={{ fontWeight: 400 }}>
                <input type="checkbox" checked={Boolean(edit.existing)} onChange={(e) => setEdit((s) => ({ ...s, existing: e.target.checked ? read.duplicate.id : '' }))} /> Update that event instead of adding a new one
              </label>
            </p>
          )}
          <div style={grid}>
            <div style={full}>
              <label htmlFor="fb-title"><strong>Event name</strong></label>
              <input id="fb-title" style={input} value={edit.title} onChange={set('title')} />
            </div>
            <div style={field}><label htmlFor="fb-date"><strong>Date</strong></label><input id="fb-date" type="date" style={input} value={edit.startDate} onChange={set('startDate')} /></div>
            <div style={field}><label htmlFor="fb-start"><strong>Starts</strong></label><input id="fb-start" type="time" style={input} value={edit.startTime} onChange={set('startTime')} /></div>
            <div style={field}><label htmlFor="fb-end"><strong>Ends</strong></label><input id="fb-end" type="time" style={input} value={edit.endTime} onChange={set('endTime')} /></div>
            <div style={field}><label htmlFor="fb-price"><strong>Price</strong></label><input id="fb-price" style={input} value={edit.priceText} onChange={set('priceText')} placeholder="Free entry / £10" /></div>
            <div style={field}>
              <label htmlFor="fb-venue"><strong>Venue</strong></label>
              <select id="fb-venue" style={input} value={edit.venue} onChange={set('venue')}>
                <option value="">{edit.newVenueName ? 'Not listed (see below)' : 'None'}</option>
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
            {!edit.venue && (
              <>
                <div style={field}><label htmlFor="fb-vname"><strong>Venue name from Facebook</strong></label><input id="fb-vname" style={input} value={edit.newVenueName} onChange={set('newVenueName')} /></div>
                <div style={field}><label htmlFor="fb-vaddr"><strong>Address</strong></label><input id="fb-vaddr" style={input} value={edit.newVenueAddress} onChange={set('newVenueAddress')} /></div>
              </>
            )}
            <div style={full}><label htmlFor="fb-tickets"><strong>Ticket link</strong></label><input id="fb-tickets" style={input} value={edit.bookingUrl} onChange={set('bookingUrl')} placeholder="https://" /></div>
            <div style={full}>
              <label htmlFor="fb-desc"><strong>Description</strong></label>
              <textarea id="fb-desc" style={{ ...input, minHeight: 140 }} value={edit.description} onChange={set('description')} />
            </div>
            <div style={full}>
              <label htmlFor="fb-img"><strong>Picture</strong></label>
              {edit.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={edit.imageUrl} alt="" referrerPolicy="no-referrer" style={{ maxWidth: 320, borderRadius: 6, display: 'block' }} />
              )}
              <input id="fb-img" style={input} value={edit.imageUrl} onChange={set('imageUrl')} placeholder="Picture link from Facebook (optional)" />
              <p style={hint}>Downloaded into the Image library and used as the poster.</p>
              {edit.existing && (
                <label><input type="checkbox" checked={edit.replaceImage} onChange={set('replaceImage')} /> Replace the event’s current poster</label>
              )}
            </div>
            <div style={full}>
              <strong>Save as</strong>
              <label><input type="radio" name="fb-status" checked={!edit.publish} onChange={() => setEdit((s) => ({ ...s, publish: false }))} /> Waiting for review (check it first)</label>
              <label><input type="radio" name="fb-status" checked={edit.publish} onChange={() => setEdit((s) => ({ ...s, publish: true }))} /> Publish now</label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--style-primary btn--size-small" disabled={busy || !edit.title || !edit.startDate} onClick={create}>
              {busy ? 'Saving…' : edit.existing ? 'Update event' : 'Create event'}
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-small" onClick={reset}>Start again</button>
          </div>
        </>
      )}
      {saved && (
        <p role="status" style={{ marginBottom: 0 }}>
          Event saved. {saved.note} <a href={`/admin/collections/events/${saved.id}`}>Open the event</a>
        </p>
      )}
      {error && <p role="alert" style={{ color: 'var(--theme-error-500)', marginBottom: 0 }}>{error}</p>}
    </section>
  )
}
