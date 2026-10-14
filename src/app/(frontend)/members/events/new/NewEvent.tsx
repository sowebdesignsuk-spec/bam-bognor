'use client'
import Link from 'next/link'
import React, { useActionState, useState } from 'react'
import { EventForm } from './EventForm'
import { readFacebookEvent, type FacebookStepState } from './facebookAction'

type Opt = { id: number; name: string }
type Props = { venues: Opt[]; categories: Opt[]; organisations: Opt[]; canFeature: boolean; remainingText?: string; start?: 'manual' | 'facebook'; defaultVenue?: number }

/** "Submit an event": choose to add it yourself or import it from Facebook, then the usual form. */
export function NewEvent(props: Props) {
  const [mode, setMode] = useState<'choose' | 'manual' | 'facebook'>(props.start ?? 'choose')
  const [fb, fbAction, reading] = useActionState<FacebookStepState, FormData>(readFacebookEvent, {})
  const [editing, setEditing] = useState(false)

  if (mode === 'choose') {
    return (
      <div className="event-start">
        {props.remainingText && <p className="bam-form__callout">{props.remainingText}</p>}
        <h2 className="event-start__title">How would you like to add your event?</h2>
        <div className="event-start__options">
          <button type="button" className="event-start__option" onClick={() => setMode('manual')}>
            <strong>Add it myself</strong>
            <span>Fill in a short form with the date, place and details.</span>
          </button>
          <button type="button" className="event-start__option" onClick={() => setMode('facebook')}>
            <strong>Import from Facebook</strong>
            <span>Already on Facebook? Paste the event and we’ll fill in the form for you to check.</span>
          </button>
        </div>
        <p><Link href="/members">Back to my dashboard</Link></p>
      </div>
    )
  }

  const switcher = (
    <p className="event-start__switch">
      {mode === 'facebook' ? (
        <>Not on Facebook? <button type="button" className="linkish" onClick={() => setMode('manual')}>Add it myself instead</button></>
      ) : (
        <>Already on Facebook? <button type="button" className="linkish" onClick={() => setMode('facebook')}>Import it from Facebook</button></>
      )}
    </p>
  )

  if (mode === 'manual') {
    return (
      <>
        {switcher}
        <EventForm {...props} initial={props.defaultVenue ? { venue: String(props.defaultVenue) } : undefined} />
      </>
    )
  }

  const result = fb.result
  if (result && !editing) {
    const missing = result.missing
    const note = (
      <div className="bam-form__callout import-note" role="status">
        <p>
          <strong>{result.fromFacebook ? 'We’ve filled in the form from the Facebook event.' : 'We’ve filled in what we could from Facebook.'}</strong> Please check everything below, especially the date, time and venue, before sending it.
        </p>
        {missing.length > 0 && <p>We couldn’t find {missing.length > 1 ? `${missing.slice(0, -1).join(', ')} or ${missing[missing.length - 1]}` : missing[0]}. Please add {missing.length === 1 ? 'it' : 'them'} below.</p>}
        {result.duplicate && (
          <p className="import-note__warn">
            This Facebook event is already on the website{result.duplicate.status === 'pending' ? ' (waiting for review)' : ''}: “{result.duplicate.title}”.
            {result.duplicate.slug && result.duplicate.status === 'published' && <> <Link href={`/whats-on/${result.duplicate.slug}`}>View it</Link>.</>}
          </p>
        )}
        <p>
          <button type="button" className="linkish" onClick={() => setEditing(true)}>Paste something different</button>
        </p>
      </div>
    )
    return <EventForm key={JSON.stringify(result.values)} {...props} initial={!result.values.venue && !result.values.newVenueName && props.defaultVenue ? { ...result.values, venue: String(props.defaultVenue) } : result.values} imageUrl={result.imageUrl} importNote={note} />
  }

  return (
    <>
      {switcher}
      <form action={(f) => { setEditing(false); return fbAction(f) }} className="bam-form" noValidate>
        {props.remainingText && <p className="bam-form__callout">{props.remainingText}</p>}
        {fb.error && (
          <div className="form-errors" role="alert">
            <p>{fb.error}</p>
          </div>
        )}
        <fieldset className="bam-form__section">
          <legend><span className="bam-form__step">1</span> Import from Facebook</legend>
          <label>
            Facebook event link
            <span className="bam-form__hint">Open the event on Facebook and copy the address from your browser, or use Share → Copy link.</span>
            <input name="fbUrl" type="url" inputMode="url" placeholder="https://www.facebook.com/events/…" defaultValue={fb.url} />
          </label>
          <details className="fb-paste" open={Boolean(fb.error || fb.text)}>
            <summary>Facebook didn’t share the details? Paste them instead</summary>
            <label>
              Event details from Facebook <span className="opt">optional</span>
              <span className="bam-form__hint">
                Public events usually come through from the link alone. If not, open the event on Facebook, click <em>See more</em>, select everything from the date down to the
                end of the description, copy it and paste it here.
              </span>
              <textarea name="fbText" rows={10} defaultValue={fb.text} placeholder={'SATURDAY, 18 OCTOBER 2026 AT 19:30 – 23:00\nJazz Night at The Waverley\nThe Waverley, Marine Drive West, Bognor Regis\n\nDetails\nAn evening of jazz…'} />
            </label>
          </details>
        </fieldset>
        <div className="bam-form__submit">
          <button type="submit" disabled={reading}>{reading ? 'Getting the event from Facebook…' : 'Get event details'}</button>
          <Link href="/members">Cancel</Link>
          <p className="bam-form__hint">Nothing is sent yet: you’ll check the details on the next step.</p>
        </div>
      </form>
    </>
  )
}
