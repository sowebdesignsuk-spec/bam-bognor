'use client'
import Link from 'next/link'
import React, { useActionState, useState } from 'react'
import { startDonation, type DonateState } from '@/lib/donations/actions'
import { FieldError, FormErrors, SpamGuard } from '../forms/SpamGuard'

export type DonationOption = { amount: number; description?: string | null; isDefault?: boolean | null }

const money = (n: number) => `£${Number.isInteger(n) ? n : n.toFixed(2)}`

export function DonationForm({
  options,
  minimum,
  allowMonthly,
  giftAid,
  giftAidCharity,
  ready,
  testMode,
  siteKey,
}: {
  options: DonationOption[]
  minimum: number
  allowMonthly: boolean
  giftAid: boolean
  giftAidCharity?: string | null
  ready: boolean
  testMode: boolean
  siteKey?: string
}) {
  const [state, action, pending] = useActionState<DonateState, FormData>(startDonation, {})
  const v = state.values ?? {}
  const err = state.fieldErrors
  const initial = v.amount || String(options.find((o) => o.isDefault)?.amount ?? options[1]?.amount ?? options[0]?.amount ?? 'other')
  const [amount, setAmount] = useState(initial)
  const [other, setOther] = useState(v.otherAmount ?? '')
  const [frequency, setFrequency] = useState(v.frequency || 'one_off')
  const [anon, setAnon] = useState(v.anonymous === 'on')
  const [ga, setGa] = useState(v.giftAid === 'on')
  const chosen = options.find((o) => String(o.amount) === amount)
  const total = amount === 'other' ? Number(other.replace(/[£,\s]/g, '')) || 0 : Number(amount)
  const inv = (k: string) => (err?.[k] ? { 'aria-invalid': true as const, 'aria-describedby': `e-${k}` } : {})

  return (
    <form action={action} className={`donate-card bam-form${ready ? '' : ' donate-card--preview'}`} noValidate onSubmit={(e) => { if (!ready) e.preventDefault() }}>
      {!ready && (
        <p className="donate-soon" role="note">
          <strong>Online donations open soon.</strong> We’re setting up secure card payments. In the meantime, <Link href="/contact">get in touch</Link> if you’d like to support BAM.
        </p>
      )}
      {ready && testMode && <p className="donate-test" role="note">Test mode: no real money will be taken. Use card 4242 4242 4242 4242.</p>}
      <FormErrors message={state.message} fieldErrors={err} />

      {allowMonthly && (
        <div className="donate-freq" role="radiogroup" aria-label="How often">
          {[
            ['one_off', 'Give once'],
            ['monthly', 'Give monthly'],
          ].map(([val, label]) => (
            <label key={val} className={frequency === val ? 'is-on' : ''}>
              <input type="radio" name="frequency" value={val} checked={frequency === val} onChange={() => setFrequency(val)} />
              {label}
            </label>
          ))}
        </div>
      )}
      {!allowMonthly && <input type="hidden" name="frequency" value="one_off" />}

      <fieldset className="donate-amounts" id="f-amount">
        <legend>Choose an amount</legend>
        <div className="donate-amounts__grid">
          {options.map((o) => (
            <label key={o.amount} className={`donate-amount${amount === String(o.amount) ? ' is-on' : ''}`}>
              <input type="radio" name="amount" value={o.amount} checked={amount === String(o.amount)} onChange={() => setAmount(String(o.amount))} />
              <strong>{money(o.amount)}</strong>
              {frequency === 'monthly' && <span>a month</span>}
            </label>
          ))}
          <label className={`donate-amount donate-amount--other${amount === 'other' ? ' is-on' : ''}`}>
            <input type="radio" name="amount" value="other" checked={amount === 'other'} onChange={() => setAmount('other')} />
            <strong>Other</strong>
          </label>
        </div>
        {amount === 'other' && (
          <label className="donate-other">
            Your amount (£{minimum} or more)
            <span className="donate-other__input">
              <span aria-hidden="true">£</span>
              <input name="otherAmount" inputMode="decimal" autoFocus value={other} onChange={(e) => setOther(e.target.value)} placeholder={String(minimum * 5)} {...inv('amount')} />
            </span>
          </label>
        )}
        <FieldError name="amount" errors={err} />
        {chosen?.description && <p className="donate-impact">{money(chosen.amount)} {frequency === 'monthly' ? 'a month ' : ''}{chosen.description.replace(/^./, (c) => c.toLowerCase())}</p>}
      </fieldset>

      <div className="bam-form__grid">
        <label id="f-name">
          Your name {!anon && <span className="req">required</span>}
          <input name="name" autoComplete="name" defaultValue={v.name} {...inv('name')} />
          <FieldError name="name" errors={err} />
        </label>
        <label id="f-email">
          Email <span className="req">required</span>
          <input name="email" type="email" autoComplete="email" defaultValue={v.email} {...inv('email')} />
          <span className="bam-form__hint">For your receipt. We won’t share it.</span>
          <FieldError name="email" errors={err} />
        </label>
      </div>

      <label>
        Leave a message <span className="opt">optional</span>
        <textarea name="message" rows={2} maxLength={300} defaultValue={v.message} placeholder="Why you’re supporting BAM" />
      </label>
      <label>
        In memory or in honour of <span className="opt">optional</span>
        <input name="inMemoryOf" defaultValue={v.inMemoryOf} maxLength={120} />
      </label>

      <div className="donate-checks">
        <label className="check">
          <input type="checkbox" name="anonymous" checked={anon} onChange={(e) => setAnon(e.target.checked)} />
          <span>Donate anonymously</span>
        </label>
        {!anon && (
          <label className="check">
            <input type="checkbox" name="showOnWall" defaultChecked={v.showOnWall === 'on'} />
            <span>Show my first name and message on the supporters wall</span>
          </label>
        )}
      </div>

      {giftAid && (
        <div className="bam-form__callout donate-giftaid">
          <label className="check">
            <input type="checkbox" name="giftAid" checked={ga} onChange={(e) => setGa(e.target.checked)} />
            <span>
              <strong>Boost your donation by 25% with Gift Aid.</strong> I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax than the amount of Gift Aid claimed on all my donations in that tax year, it is my responsibility to pay any difference. I want {giftAidCharity || 'this charity'} to treat this and any donations I make in the future or have made in the past four years as Gift Aid donations.
            </span>
          </label>
          {ga && (
            <div className="bam-form__grid">
              <label id="f-giftAidName">Full name<input name="giftAidName" autoComplete="name" defaultValue={v.giftAidName} {...inv('giftAidName')} /><FieldError name="giftAidName" errors={err} /></label>
              <label id="f-giftAidHouse">House name or number<input name="giftAidHouse" defaultValue={v.giftAidHouse} {...inv('giftAidHouse')} /><FieldError name="giftAidHouse" errors={err} /></label>
              <label id="f-giftAidPostcode">Postcode<input name="giftAidPostcode" autoComplete="postal-code" defaultValue={v.giftAidPostcode} {...inv('giftAidPostcode')} /><FieldError name="giftAidPostcode" errors={err} /></label>
            </div>
          )}
        </div>
      )}

      <SpamGuard siteKey={siteKey} />
      <button type="submit" className="donate-submit" disabled={!ready || pending || !total} aria-describedby={!ready ? 'donate-soon-note' : undefined}>
        {pending ? 'Taking you to secure payment…' : total ? `Donate ${money(total)}${frequency === 'monthly' ? ' a month' : ''}` : 'Donate'}
      </button>
      {!ready && <p className="donate-secure" id="donate-soon-note">Online donations open soon.</p>}
      <p className="donate-secure">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
        Secure payment by Stripe. Card, Apple Pay and Google Pay accepted.{frequency === 'monthly' ? ' Cancel monthly giving at any time.' : ''}
      </p>
    </form>
  )
}
