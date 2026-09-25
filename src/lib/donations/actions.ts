'use server'
import { redirect } from 'next/navigation'
import { siteUrl } from '../email'
import { getPayloadClient } from '../site'
import { checkSpam } from '../spam'
import { getStripe } from './stripe'

export type DonateState = { message?: string | null; fieldErrors?: Record<string, string>; values?: Record<string, string> }

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? '').trim().slice(0, max)

/** Validates the donation form, records a "started" donation, then sends the donor to Stripe's checkout. */
export async function startDonation(_prev: DonateState, form: FormData): Promise<DonateState> {
  const values: Record<string, string> = {}
  for (const k of ['frequency', 'amount', 'otherAmount', 'name', 'email', 'message', 'inMemoryOf', 'giftAidName', 'giftAidHouse', 'giftAidPostcode']) values[k] = str(form, k, k === 'message' ? 300 : 200)
  for (const k of ['anonymous', 'showOnWall', 'giftAid']) if (form.get(k) === 'on') values[k] = 'on'

  const payload = await getPayloadClient()
  const settings: any = await payload.findGlobal({ slug: 'donation-settings', depth: 0 })
  const stripe = getStripe()
  if (!stripe) return { message: 'Online donations are not switched on yet. Please check back soon.', values }

  const min = Number(settings?.minimum || 3)
  const monthly = values.frequency === 'monthly' && settings?.allowMonthly !== false
  const raw = values.amount === 'other' ? values.otherAmount.replace(/[£,\s]/g, '') : values.amount
  const amount = Math.round(Number(raw) * 100) / 100

  const e: Record<string, string> = {}
  if (!raw || !Number.isFinite(amount) || amount <= 0) e.amount = 'Choose an amount, or enter your own'
  else if (amount < min) e.amount = `The smallest donation we can take online is £${min}`
  else if (amount > 10000) e.amount = 'For donations over £10,000, please contact us'
  if (!values.name && !values.anonymous) e.name = 'Enter your name, or tick "Donate anonymously"'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) e.email = 'Enter your email address so we can send your receipt'
  const giftAid = Boolean(settings?.giftAidEnabled && values.giftAid)
  if (giftAid) {
    if (!values.giftAidName) e.giftAidName = 'Enter your full name for Gift Aid'
    if (!values.giftAidHouse) e.giftAidHouse = 'Enter your house name or number'
    if (!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(values.giftAidPostcode)) e.giftAidPostcode = 'Enter a UK postcode'
  }
  if (Object.keys(e).length) return { message: 'Please fix the following', fieldErrors: e, values }

  const spam = await checkSpam(form)
  if (spam) return { message: spam, values }

  let url: string | null = null
  try {
    const donation = await payload.create({
      collection: 'donations',
      overrideAccess: true,
      data: {
        amount,
        frequency: monthly ? 'monthly' : 'one_off',
        status: 'started',
        donorName: values.name || undefined,
        donorEmail: values.email.toLowerCase(),
        anonymous: Boolean(values.anonymous),
        showOnWall: Boolean(values.showOnWall) && !values.anonymous,
        message: values.message || undefined,
        inMemoryOf: values.inMemoryOf || undefined,
        giftAid: giftAid ? { declared: true, fullName: values.giftAidName, houseNameOrNumber: values.giftAidHouse, postcode: values.giftAidPostcode.toUpperCase() } : undefined,
      } as any,
    })
    const metadata = { kind: 'donation', donationId: String(donation.id) }
    const base = siteUrl()
    const session = await stripe.checkout.sessions.create({
      mode: monthly ? 'subscription' : 'payment',
      customer_email: values.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'gbp',
            unit_amount: Math.round(amount * 100),
            product_data: { name: monthly ? 'Monthly donation to Bognor Arts & Music' : 'Donation to Bognor Arts & Music' },
            ...(monthly ? { recurring: { interval: 'month' as const } } : {}),
          },
        },
      ],
      metadata,
      ...(monthly ? { subscription_data: { metadata } } : { submit_type: 'donate' as const, payment_intent_data: { metadata } }),
      success_url: `${base}/donate/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/donate?cancelled=1`,
    })
    await payload.update({ collection: 'donations', id: donation.id, overrideAccess: true, context: { skipNotifications: true }, data: { stripe: { checkoutSessionId: session.id, livemode: session.livemode } } as any })
    url = session.url
  } catch (err) {
    payload.logger.error({ err, msg: 'Could not start donation checkout' })
    return { message: 'Sorry, we couldn’t connect to our payment provider. Please try again in a moment.', values }
  }
  if (!url) return { message: 'Sorry, something went wrong. Please try again.', values }
  redirect(url)
}
