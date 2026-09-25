import React from 'react'
import { getDonationTotals, getSupporters } from '@/lib/donations/service'
import { stripeReady, stripeTestMode } from '@/lib/donations/stripe'
import { formatDate, getPayloadClient } from '@/lib/site'
import { turnstileSiteKey } from '@/lib/spam'
import { WaveUnderline } from '../Wave'
import { DonationForm } from './DonationForm'

const money = (n: number) => `£${n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`

/** The "Donation form" page section: progress bar, form and supporters wall, all driven by Donation settings. */
export async function DonationSection({ heading, intro, showProgress, showWall }: { heading?: string | null; intro?: string | null; showProgress?: boolean | null; showWall?: boolean | null }) {
  const payload = await getPayloadClient()
  const s: any = await payload.findGlobal({ slug: 'donation-settings', depth: 0 }).catch(() => ({}))
  const options = (s?.amounts?.length ? s.amounts : [{ amount: 5 }, { amount: 10, isDefault: true }, { amount: 25 }, { amount: 50 }]).map((a: any) => ({
    amount: Number(a.amount),
    description: a.description,
    isDefault: a.isDefault,
  }))
  const progressOn = showProgress !== false && s?.target?.show !== false && Number(s?.target?.amount) > 0
  const wallOn = showWall !== false && s?.showWall !== false
  const [totals, supporters] = await Promise.all([
    progressOn ? getDonationTotals(payload, s?.target?.countFrom, s?.target?.startingAmount) : null,
    wallOn ? getSupporters(payload, s?.wallCount || 12) : [],
  ])
  const target = Number(s?.target?.amount || 0)
  const pct = totals && target ? Math.min(100, Math.round((totals.raised / target) * 100)) : 0

  return (
    <section className="section donate" id="donate" aria-labelledby="donate-h">
      <div className="donate__grid">
        <div className="donate__info">
          {heading && <h2 id="donate-h">{heading}<WaveUnderline className="underline" /></h2>}
          {intro && <p className="lede">{intro}</p>}
          {totals && (
            <div className="donate-progress">
              <p className="donate-progress__heading">{s?.target?.heading || 'Our fundraising goal'}</p>
              <p className="donate-progress__figures">
                <strong>{money(totals.raised)}</strong> raised of {money(target)}
              </p>
              <div className="donate-progress__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${pct}% of the target raised`}>
                <span style={{ width: `${Math.max(pct, totals.raised > 0 ? 3 : 0)}%` }} />
              </div>
              <p className="donate-progress__meta">
                {totals.donors} {totals.donors === 1 ? 'donation' : 'donations'} since {formatDate(totals.from)}
                {totals.monthlySupporters ? ` · ${totals.monthlySupporters} monthly ${totals.monthlySupporters === 1 ? 'supporter' : 'supporters'}` : ''}
              </p>
            </div>
          )}
          {options.some((o: any) => o.description) && (
            <ul className="donate-impacts">
              {options.filter((o: any) => o.description).map((o: any) => (
                <li key={o.amount}><strong>{money(o.amount)}</strong> <span>{o.description}</span></li>
              ))}
            </ul>
          )}
        </div>
        <DonationForm
          options={options}
          minimum={Number(s?.minimum || 3)}
          allowMonthly={s?.allowMonthly !== false}
          giftAid={Boolean(s?.giftAidEnabled)}
          giftAidCharity={s?.giftAidCharityName}
          ready={stripeReady()}
          testMode={stripeTestMode()}
          siteKey={turnstileSiteKey()}
        />
      </div>

      {wallOn && supporters.length > 0 && (
        <div className="supporters">
          <h2>{s?.wallHeading || 'Thank you to our supporters'}<WaveUnderline className="underline" /></h2>
          <ul className="supporters__list">
            {supporters.map((p) => (
              <li key={p.id} className="supporter">
                <span className="supporter__avatar" aria-hidden="true">{p.name[0]?.toUpperCase()}</span>
                <div>
                  <strong>{p.name}</strong>
                  {p.monthly && <span className="supporter__tag">Monthly supporter</span>}
                  {p.message && <p>“{p.message}”</p>}
                  {p.inMemoryOf && <p className="supporter__memory">In memory of {p.inMemoryOf}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
