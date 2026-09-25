'use client'
import Link from 'next/link'
import React, { useActionState, useRef, useState } from 'react'
import { saveListing } from '@/lib/listingSave'
import type { ListingFormState } from '@/lib/listingActions'
import { FieldError, FormErrors } from '../forms/SpamGuard'

type Opt = { id: number; name: string }
type Photo = { id: number; url: string }
const PLATFORMS = ['Facebook', 'Instagram', 'X / Twitter', 'TikTok', 'YouTube', 'LinkedIn', 'Bandcamp', 'SoundCloud', 'Spotify', 'Other']

export type ListingInitial = Record<string, any> & { photos: Photo[]; logoUrl?: string | null }

async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 700_000) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82))
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}

export function ListingForm({
  type,
  initial,
  types,
  facilities,
  access,
}: {
  type: 'venue' | 'organisation'
  initial: ListingInitial
  types: Opt[]
  facilities?: Opt[]
  access?: Opt[]
}) {
  const [state, action, pending] = useActionState<ListingFormState, FormData>(saveListing, {})
  const v = { ...initial, ...(state.values ?? {}) } as Record<string, any>
  const err = state.fieldErrors
  const inv = (k: string) => (err?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})
  const [photos, setPhotos] = useState<Photo[]>(initial.photos)
  const [newPreviews, setNewPreviews] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const filesRef = useRef<HTMLInputElement>(null)
  const socials = [...(v.socials ?? []), ...Array(5).fill({ platform: 'Facebook', url: '' })].slice(0, 5)
  const checked = (list: any[] | undefined, id: number) => (list ?? []).map(String).includes(String(id))

  const move = (i: number, d: number) =>
    setPhotos((p) => {
      const n = [...p]
      const j = i + d
      if (j < 0 || j >= n.length) return p
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []).slice(0, 8)
    setBusy(true)
    const small = await Promise.all(list.map(shrink))
    const dt = new DataTransfer()
    small.forEach((f) => dt.items.add(f))
    if (filesRef.current) filesRef.current.files = dt.files
    setNewPreviews(small.map((f) => URL.createObjectURL(f)))
    setBusy(false)
  }

  const Checks = ({ name, opts, selected }: { name: string; opts: Opt[]; selected: any[] }) => (
    <div className="chips">
      {opts.map((o) => (
        <label key={o.id} className="chip-check">
          <input type="checkbox" name={name} value={o.id} defaultChecked={checked(selected, o.id)} />
          <span>{o.name}</span>
        </label>
      ))}
    </div>
  )

  return (
    <form action={action} className="bam-form" noValidate>
      <FormErrors message={state.message} fieldErrors={err} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={initial.id} />
      {photos.map((p) => <input key={p.id} type="hidden" name="keepPhotos" value={p.id} />)}

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">1</span> The basics</legend>
        <label id="f-name">
          Name <span className="req">required</span>
          <input name="name" defaultValue={v.name} {...inv('name')} />
          <FieldError name="name" errors={err} />
        </label>
        {type === 'organisation' && (
          <label>
            Short description
            <span className="bam-form__hint">One or two sentences for the directory (up to 300 characters).</span>
            <textarea name="shortDescription" rows={2} maxLength={300} defaultValue={v.shortDescription} />
          </label>
        )}
        <label>
          {type === 'venue' ? 'About the venue' : 'About us'}
          <span className="bam-form__hint">Leave a blank line between paragraphs.</span>
          <textarea name={type === 'venue' ? 'description' : 'about'} rows={7} defaultValue={type === 'venue' ? v.description : v.about} />
        </label>
        {type === 'organisation' && (
          <label>
            What you do
            <textarea name="activities" rows={3} defaultValue={v.activities} placeholder="e.g. rehearsals, workshops, performances" />
          </label>
        )}
        {types.length > 0 && (
          <fieldset className="choice-group">
            <legend>Type of {type}</legend>
            <Checks name="types" opts={types} selected={v.types} />
          </fieldset>
        )}
        {type === 'venue' && (
          <label id="f-capacity" className="field--short">
            Capacity (people)
            <input name="capacity" inputMode="numeric" defaultValue={v.capacity} {...inv('capacity')} />
            <FieldError name="capacity" errors={err} />
          </label>
        )}
      </fieldset>

      <fieldset className="bam-form__section" id="f-newPhotos">
        <legend><span className="bam-form__step">2</span> Photos</legend>
        {type === 'organisation' && (
          <div className="logo-edit">
            {v.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="logo-edit__img" src={v.logoUrl} alt="" />
            )}
            <label id="f-logo">
              {v.logoUrl ? 'Replace logo' : 'Logo'} <span className="opt">optional</span>
              <input name="logo" type="file" accept="image/jpeg,image/png,image/webp" />
              <FieldError name="logo" errors={err} />
            </label>
          </div>
        )}
        {photos.length > 0 ? (
          <ul className="photo-list">
            {photos.map((p, i) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" />
                {i === 0 && <span className="photo-list__main">Main photo</span>}
                <div className="photo-list__tools">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">←</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Move later">→</button>
                  <button type="button" onClick={() => setPhotos((ps) => ps.filter((x) => x.id !== p.id))} aria-label="Remove photo">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bam-form__hint">No photos yet. The first photo is shown in the directory.</p>
        )}
        <label>
          Add photos <span className="opt">up to 8 at a time</span>
          <span className="bam-form__hint">JPG, PNG or WebP. Large photos are made smaller automatically. Only use photos you have permission to share.</span>
          <input ref={filesRef} name="newPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onFiles} />
          <FieldError name="newPhotos" errors={err} />
        </label>
        {busy && <p className="bam-form__hint" role="status">Preparing your photos…</p>}
        {newPreviews.length > 0 && (
          <ul className="photo-list photo-list--new">
            {newPreviews.map((u) => (
              // eslint-disable-next-line @next/next/no-img-element
              <li key={u}><img src={u} alt="" /><span className="photo-list__main">New</span></li>
            ))}
          </ul>
        )}
      </fieldset>

      {type === 'venue' && (
        <fieldset className="bam-form__section">
          <legend><span className="bam-form__step">3</span> Location</legend>
          <div className="bam-form__grid">
            <label>Address line 1<input name="line1" defaultValue={v.line1} autoComplete="address-line1" /></label>
            <label>Address line 2<input name="line2" defaultValue={v.line2} autoComplete="address-line2" /></label>
            <label>Town<input name="town" defaultValue={v.town || 'Bognor Regis'} /></label>
            <label>Postcode<input name="postcode" defaultValue={v.postcode} autoComplete="postal-code" /></label>
            <label>Area<input name="area" defaultValue={v.area} placeholder="e.g. Town Centre, Felpham" /></label>
          </div>
          <label>Parking<textarea name="parking" rows={2} defaultValue={v.parking} /></label>
          <label>Getting here by bus or train<textarea name="publicTransport" rows={2} defaultValue={v.publicTransport} /></label>
        </fieldset>
      )}

      {type === 'venue' && (
        <fieldset className="bam-form__section">
          <legend><span className="bam-form__step">4</span> Facilities and accessibility</legend>
          {facilities && facilities.length > 0 && (
            <fieldset className="choice-group">
              <legend>Facilities</legend>
              <Checks name="facilities" opts={facilities} selected={v.facilities} />
            </fieldset>
          )}
          <label>Stage, sound, lighting and other event facilities<textarea name="performanceFacilities" rows={3} defaultValue={v.performanceFacilities} /></label>
          {access && access.length > 0 && (
            <fieldset className="choice-group">
              <legend>Accessibility</legend>
              <Checks name="access" opts={access} selected={v.access} />
            </fieldset>
          )}
          <label>
            Accessibility details
            <span className="bam-form__hint">Step-free routes, toilets, hearing loop, seating, quiet spaces…</span>
            <textarea name="accessibilityNotes" rows={3} defaultValue={v.accessibilityNotes} />
          </label>
          <label>Anything else<textarea name="otherInfo" rows={2} defaultValue={v.otherInfo} /></label>
        </fieldset>
      )}

      <fieldset className="bam-form__section">
        <legend><span className="bam-form__step">{type === 'venue' ? 5 : 3}</span> Contact details</legend>
        <p className="bam-form__hint">Shown on your public page, so use details you’re happy to share.</p>
        <div className="bam-form__grid">
          <label>Contact name<input name="contactName" defaultValue={v.contactName} /></label>
          <label id="f-contactEmail">Email<input name="contactEmail" type="email" defaultValue={v.contactEmail} {...inv('contactEmail')} /><FieldError name="contactEmail" errors={err} /></label>
          <label>Phone<input name="contactPhone" type="tel" defaultValue={v.contactPhone} /></label>
          <label id="f-website">Website<input name="website" type="url" defaultValue={v.website} placeholder="https://" {...inv('website')} /><FieldError name="website" errors={err} /></label>
        </div>
        <fieldset className="choice-group">
          <legend>Social media <span className="opt">up to 5</span></legend>
          <div className="social-rows">
            {socials.map((s, i) => (
              <div key={i} className="social-row" id={`f-socialUrl${i}`}>
                <select name={`socialPlatform${i}`} defaultValue={s.platform} aria-label={`Social link ${i + 1} platform`}>
                  {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <input name={`socialUrl${i}`} type="url" defaultValue={s.url} placeholder="https://" aria-label={`Social link ${i + 1} address`} {...inv(`socialUrl${i}`)} />
                <FieldError name={`socialUrl${i}`} errors={err} />
              </div>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <div className="bam-form__submit">
        <button type="submit" disabled={pending || busy}>{pending ? 'Saving…' : 'Save changes'}</button>
        <Link href="/members">Back to my dashboard</Link>
      </div>
    </form>
  )
}
