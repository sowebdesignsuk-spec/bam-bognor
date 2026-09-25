import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getDonationTotals, getSupporters, handleStripeEvent } from '@/lib/donations/service'

/** Simulated Stripe webhook events -> Donations records (no real Stripe calls). */
let payload: Payload
const stamp = Date.now()
const created: number[] = []
const ev = (type: string, object: any) => ({ id: `evt_${stamp}_${Math.random()}`, type, livemode: false, created: Math.floor(Date.now() / 1000), data: { object } }) as any

const start = async (data: any) => {
  const d = await payload.create({ collection: 'donations', overrideAccess: true, context: { skipNotifications: true }, data: { status: 'started', ...data } })
  created.push(d.id as number)
  return d
}

describe('Donations and Stripe webhooks', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })
  afterAll(async () => {
    await payload.delete({ collection: 'donations', where: { donorEmail: { like: `${stamp}` } }, overrideAccess: true })
  })

  it('marks a one-off donation paid, once, and shows it on the wall', async () => {
    const d = await start({ amount: 10, frequency: 'one_off', donorName: 'Ada Lovelace', donorEmail: `ada.${stamp}@example.com`, showOnWall: true, message: 'Love the gigs' })
    const session = { id: `cs_test_${stamp}a`, mode: 'payment', payment_status: 'paid', amount_total: 1000, metadata: { kind: 'donation', donationId: String(d.id) }, payment_intent: `pi_${stamp}a`, customer_details: { email: `ada.${stamp}@example.com` } }
    expect(await handleStripeEvent(payload, ev('checkout.session.completed', session))).toBe('marked paid')
    expect(await handleStripeEvent(payload, ev('checkout.session.completed', session))).toBe('already paid')
    const after = await payload.findByID({ collection: 'donations', id: d.id, overrideAccess: true })
    expect(after.status).toBe('paid')
    expect(after.stripe?.paymentIntentId).toBe(`pi_${stamp}a`)
    const wall = await getSupporters(payload, 50)
    expect(wall.some((w) => w.name === 'Ada' && w.message === 'Love the gigs')).toBe(true)
  })

  it('keeps anonymous donors off the wall', async () => {
    const d = await start({ amount: 5, frequency: 'one_off', donorEmail: `anon.${stamp}@example.com`, anonymous: true, showOnWall: false, donorName: 'Secret Person' })
    await handleStripeEvent(payload, ev('checkout.session.completed', { id: `cs_test_${stamp}b`, mode: 'payment', payment_status: 'paid', amount_total: 500, metadata: { kind: 'donation', donationId: String(d.id) } }))
    const wall = await getSupporters(payload, 50)
    expect(wall.some((w) => w.name === 'Secret')).toBe(false)
  })

  it('records monthly renewals, ignores the first invoice, and ends on cancellation', async () => {
    const sub = `sub_${stamp}`
    const d = await start({ amount: 15, frequency: 'monthly', donorName: 'Grace Hopper', donorEmail: `grace.${stamp}@example.com` })
    await handleStripeEvent(payload, ev('checkout.session.completed', { id: `cs_test_${stamp}c`, mode: 'subscription', payment_status: 'paid', amount_total: 1500, subscription: sub, customer: `cus_${stamp}`, metadata: { kind: 'donation', donationId: String(d.id) } }))
    expect(await handleStripeEvent(payload, ev('invoice.paid', { id: `in_${stamp}1`, billing_reason: 'subscription_create', subscription: sub, amount_paid: 1500 }))).toBe('ignored: not a renewal')
    expect(await handleStripeEvent(payload, ev('invoice.paid', { id: `in_${stamp}2`, billing_reason: 'subscription_cycle', subscription: sub, amount_paid: 1500 }))).toBe('renewal recorded')
    expect(await handleStripeEvent(payload, ev('invoice.paid', { id: `in_${stamp}2`, billing_reason: 'subscription_cycle', subscription: sub, amount_paid: 1500 }))).toBe('already recorded')
    const renewals = await payload.find({ collection: 'donations', where: { and: [{ 'stripe.subscriptionId': { equals: sub } }, { isRenewal: { equals: true } }] }, overrideAccess: true })
    expect(renewals.totalDocs).toBe(1)
    expect(renewals.docs[0].amount).toBe(15)
    let totals = await getDonationTotals(payload)
    expect(totals.monthlySupporters).toBeGreaterThanOrEqual(1)
    expect(await handleStripeEvent(payload, ev('customer.subscription.deleted', { id: sub }))).toBe('monthly giving ended')
    const first = await payload.findByID({ collection: 'donations', id: d.id, overrideAccess: true })
    expect(first.subscriptionActive).toBe(false)
  })

  it('marks refunds', async () => {
    const d = await start({ amount: 20, frequency: 'one_off', donorEmail: `refund.${stamp}@example.com`, donorName: 'Refund Test' })
    await handleStripeEvent(payload, ev('checkout.session.completed', { id: `cs_test_${stamp}d`, mode: 'payment', payment_status: 'paid', amount_total: 2000, payment_intent: `pi_${stamp}d`, metadata: { kind: 'donation', donationId: String(d.id) } }))
    expect(await handleStripeEvent(payload, ev('charge.refunded', { refunded: true, payment_intent: `pi_${stamp}d` }))).toBe('marked refunded')
  })

  it('ignores checkouts that are not donations', async () => {
    expect(await handleStripeEvent(payload, ev('checkout.session.completed', { id: 'cs_other', payment_status: 'paid', metadata: {} }))).toBe('ignored: not a donation')
  })

  it('does not let the public create donations through the API', async () => {
    await expect(payload.create({ collection: 'donations', overrideAccess: false, data: { amount: 1, frequency: 'one_off', status: 'paid' } as any })).rejects.toThrow()
  })
})
