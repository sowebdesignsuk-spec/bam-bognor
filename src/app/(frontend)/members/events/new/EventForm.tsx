'use client'
import Link from 'next/link'
import React, { useActionState, useRef, useState } from 'react'
import { FieldError, FormErrors } from '@/components/forms/SpamGuard'
import { submitEvent, type EventFormState } from './actions'

type Opt = { id: number; name: string }

/** Shrinks large photos in the browser (max 2000px, JPEG) so uploads are quick and stay under the server limit. */
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 900_000) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    if (!blob) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export function EventForm({
  venues,
  categories,
  organisations,
  canFeature,
  remainingText,
  initial,
  imageUrl,
  importNote,
}: {
  venues: Opt[]
  categories: Opt[]
  organisations: Opt[]
  canFeature: boolean
  remainingText?: string
  /** Values to start with, e.g. from a Facebook import. */
  initial?: Record<string, any>
  /** A picture found on Facebook that can be used as the poster. */
  imageUrl?: string
  importNote?: React.ReactNode
}) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(submitEvent, {})
  const v = (state.values ?? initial ?? {}) as Record<string, any>
  const [useFbImage, setUseFbImage] = useState(Boolean(imageUrl) && v.usePosterUrl !== 'off')
  const err = state.fieldErrors
  const [free, setFree] = useState(v.isFree === 'on')
  const [freq, setFreq] = useState<string>(v.frequency || 'none')
  const [venueMode, setVenueMode] = useState<'list' | 'new'>(v.newVenueName && !v.venue ? 'new' : 'list')
  const [preview, setPreview] = useState<string | null>(null)
  const [shrinking, setShrinking] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const inv = (k: string) => (err?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})
  const cats: string[] = v.categories ?? []

  const onFile = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0]
    if (!f) return setPreview(null)
    setShrinking(true)
    const small = await shrinkImage(f)
    if (small !== f && fileRef.current) {
      const dt = new DataTransfer()
      dt.items.add(small)
      fileRef.current.files = dt.files
    }
    setPreview(URL.createObjectURL(small))
    setShrinking(false)
  }

  return (
    <form action={action} className="bam-form" noValidate>
      {remainingText && <p className="bam-form__callout">{remainingText}</p>}
      {importNote}
      <FormErrors message={state.message} fieldErrors={err} />
      {v.facebookUrl && <input type="hidden" name="facebookUrl" value={v.facebookUrl} />}

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">1</span> What’s the event?</legend>
        <label id="f-title">
          Event name <span className="req">required</span>
          <input name="title" defaultValue={v.title} maxLength={120} {...inv('title')} />
          <FieldError name="title" errors={err} />
        </label>
        <label>
          Short summary <span className="opt">optional</span>
          <span className="bam-form__hint">One sentence for listings, up to 200 characters.</span>
          <input name="summary" defaultValue={v.summary} maxLength={200} />
        </label>
        <label id="f-description">
          Full description <span className="req">required</span>
          <span className="bam-form__hint">Include everything that’s on your poster: some people use screen readers and can’t read images. Leave a blank line between paragraphs.</span>
          <textarea name="description" rows={7} defaultValue={v.description} {...inv('description')} />
          <FieldError name="description" errors={err} />
        </label>
        <fieldset className="choice-group" id="f-categories">
          <legend>Categories <span className="req">required</span></legend>
          <FieldError name="categories" errors={err} />
          <div className="chips">
            {categories.map((c) => (
              <label key={c.id} className="chip-check">
                <input type="checkbox" name="categories" value={c.id} defaultChecked={cats.includes(String(c.id))} />
                <span>{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">2</span> When?</legend>
        <div className="bam-form__grid bam-form__grid--4">
          <label id="f-startDate">
            Date <span className="req">required</span>
            <input name="startDate" type="date" defaultValue={v.startDate} {...inv('startDate')} />
          </label>
          <label>
            Starts
            <input name="startTime" type="time" defaultValue={v.startTime || '19:30'} />
          </label>
          <label>
            Ends <span className="opt">optional</span>
            <input name="endTime" type="time" defaultValue={v.endTime} {...inv('endTime')} />
          </label>
          <label>
            End date <span className="opt">if different</span>
            <input name="endDate" type="date" defaultValue={v.endDate} />
          </label>
        </div>
        <FieldError name="startDate" errors={err} />
        <FieldError name="endTime" errors={err} />
        <div className="bam-form__grid">
          <label>
            Does it repeat?
            <select name="frequency" value={freq} onChange={(e) => setFreq(e.target.value)}>
              <option value="none">No, it’s a one-off</option>
              <option value="weekly">Every week</option>
              <option value="fortnightly">Every two weeks</option>
              <option value="monthly_date">Monthly on the same date</option>
              <option value="monthly_weekday">Monthly on the same weekday (e.g. 2nd Thursday)</option>
            </select>
          </label>
          {freq !== 'none' && (
            <label id="f-until">
              Repeats until <span className="req">required</span>
              <input name="until" type="date" defaultValue={v.until} {...inv('until')} />
              <FieldError name="until" errors={err} />
            </label>
          )}
        </div>
      </fieldset>

      <fieldset className="bam-form__section" id="f-venue">
        <legend><span className="bam-form__step">3</span> Where?</legend>
        <div className="seg-choice" role="radiogroup" aria-label="Venue">
          <label className={venueMode === 'list' ? 'is-on' : ''}><input type="radio" name="venueMode" checked={venueMode === 'list'} onChange={() => setVenueMode('list')} /> Choose from the directory</label>
          <label className={venueMode === 'new' ? 'is-on' : ''}><input type="radio" name="venueMode" checked={venueMode === 'new'} onChange={() => setVenueMode('new')} /> My venue isn’t listed</label>
        </div>
        {venueMode === 'list' ? (
          <label>
            Venue <span className="req">required</span>
            <select name="venue" defaultValue={v.venue} {...inv('venue')}>
              <option value="">Choose a venue…</option>
              {venues.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
        ) : (
          <div className="bam-form__grid">
            <label>Venue name <span className="req">required</span><input name="newVenueName" defaultValue={v.newVenueName} {...inv('venue')} /></label>
            <label>Address and postcode<input name="newVenueAddress" defaultValue={v.newVenueAddress} /></label>
            <p className="bam-form__hint" style={{ gridColumn: '1 / -1' }}>We’ll add the venue to the directory for you.</p>
          </div>
        )}
        <FieldError name="venue" errors={err} />
        {organisations.length > 0 && (
          <label>
            Organised by
            <select name="organisation" defaultValue={v.organisation}>
              <option value="">Just me</option>
              {organisations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        )}
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">4</span> Tickets and access</legend>
        <label className="check">
          <input type="checkbox" name="isFree" checked={free} onChange={(e) => setFree(e.target.checked)} />
          <span>It’s free to attend</span>
        </label>
        <div className="bam-form__grid">
          {!free && <label>Price<input name="priceText" defaultValue={v.priceText} placeholder="e.g. £8 / £5 concessions" /></label>}
          <label id="f-bookingUrl">
            Booking or info link <span className="opt">optional</span>
            <input name="bookingUrl" type="url" defaultValue={v.bookingUrl} placeholder="https://" {...inv('bookingUrl')} />
            <FieldError name="bookingUrl" errors={err} />
          </label>
          <label>Booking phone or email <span className="opt">optional</span><input name="bookingContact" defaultValue={v.bookingContact} /></label>
          <label>
            Suitable for
            <select name="ageGroup" defaultValue={v.ageGroup}>
              <option value="">Not specified</option>
              <option value="all">All ages</option>
              <option value="family">Families and children</option>
              <option value="12">12+</option>
              <option value="16">16+</option>
              <option value="18">18+ only</option>
            </select>
          </label>
        </div>
        <label>
          Accessibility <span className="opt">optional</span>
          <span className="bam-form__hint">For example step-free access, hearing loop, seating, BSL, relaxed performance.</span>
          <textarea name="accessibilityInfo" rows={3} defaultValue={v.accessibilityInfo} />
        </label>
        <label>Anything else? <span className="opt">optional</span><textarea name="otherInfo" rows={2} defaultValue={v.otherInfo} /></label>
      </fieldset>

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">5</span> Poster or photo</legend>
        {imageUrl && (
          <div className="fb-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="" referrerPolicy="no-referrer" />
            <label className="check">
              <input type="checkbox" name="usePosterUrl" checked={useFbImage} onChange={(e) => setUseFbImage(e.target.checked)} />
              <span>Use this picture from the Facebook event</span>
            </label>
            {useFbImage && <input type="hidden" name="posterUrl" value={imageUrl} />}
          </div>
        )}
        <label id="f-poster">
          {imageUrl ? 'Or upload a different image' : 'Image'} <span className="opt">optional</span>
          <span className="bam-form__hint">JPG, PNG or WebP. Large photos are made smaller automatically.</span>
          <input ref={fileRef} name="poster" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} {...inv('poster')} />
          <FieldError name="poster" errors={err} />
        </label>
        {shrinking && <p className="bam-form__hint" role="status">Preparing your image…</p>}
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="poster-preview" src={preview} alt="" />
        )}
        <label id="f-posterAlt">
          Describe the image
          <span className="bam-form__hint">For people who can’t see it, e.g. “Poster for Jazz on the Pier with a saxophonist on the seafront”.</span>
          <input name="posterAlt" defaultValue={v.posterAlt} maxLength={250} {...inv('posterAlt')} />
          <FieldError name="posterAlt" errors={err} />
        </label>
        <label className="check" id="f-imageRights">
          <input type="checkbox" name="imageRights" defaultChecked={v.imageRights === 'on'} {...inv('imageRights')} />
          <span>I have permission to use this image and for BAM to show it on the website.</span>
        </label>
        <FieldError name="imageRights" errors={err} />
      </fieldset>

      {canFeature && (
        <div className="bam-form__callout">
          <label className="check">
            <input type="checkbox" name="featureRequested" defaultChecked={v.featureRequested === 'on'} />
            <span><strong>Ask for this event to be featured on the homepage.</strong> A BAM editor decides which events are featured.</span>
          </label>
        </div>
      )}

      <div className="bam-form__submit">
        <button type="submit" disabled={pending || shrinking}>{pending ? 'Sending…' : 'Send for review'}</button>
        <Link href="/members">Cancel</Link>
        <p className="bam-form__hint">A BAM editor checks every event before it goes live. We’ll email you when it’s published.</p>
      </div>
    </form>
  )
}
