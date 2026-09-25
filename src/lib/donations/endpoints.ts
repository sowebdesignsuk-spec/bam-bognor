import type { Endpoint } from 'payload'
import { isStaffUser } from '../../access'
import { handleStripeEvent } from './service'
import { getStripe } from './stripe'

/** POST /api/stripe/webhook: Stripe tells us about payments here. Signature-checked. */
export const stripeWebhook: Endpoint = {
  path: '/stripe/webhook',
  method: 'post',
  handler: async (req) => {
    const stripe = getStripe()
    const secret = process.env.STRIPE_WEBHOOK_SECRET
    if (!stripe || !secret) return Response.json({ error: 'Stripe is not configured' }, { status: 503 })
    const body = await req.text!()
    const signature = req.headers.get('stripe-signature') || ''
    let event
    try {
      event = stripe.webhooks.constructEvent(body, signature, secret)
    } catch {
      return Response.json({ error: 'Invalid signature' }, { status: 400 })
    }
    try {
      const result = await handleStripeEvent(req.payload, event)
      req.payload.logger.info(`Stripe ${event.type}: ${result}`)
      return Response.json({ received: true, result })
    } catch (err) {
      req.payload.logger.error({ err, msg: `Stripe webhook failed: ${event.type}` })
      return Response.json({ error: 'Webhook handler failed' }, { status: 500 })
    }
  },
}

const csv = (v: unknown) => {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** GET /api/donations/export: spreadsheet (CSV) of donations for the treasurer. Staff only. */
export const exportDonations: Endpoint = {
  path: '/donations/export',
  method: 'get',
  handler: async (req) => {
    if (!isStaffUser(req.user)) return Response.json({ error: 'Please sign in to the admin first.' }, { status: 401 })
    const { docs } = await req.payload.find({ collection: 'donations', sort: '-createdAt', limit: 0, pagination: false, depth: 0, overrideAccess: true })
    const head = ['Date paid', 'Amount (GBP)', 'Type', 'Renewal', 'Status', 'Name', 'Email', 'Anonymous', 'Message', 'In memory of', 'Gift Aid', 'Gift Aid name', 'House', 'Postcode', 'Test payment', 'Stripe payment', 'Stripe subscription']
    const rows = docs.map((d: any) => [
      d.paidAt ? new Date(d.paidAt).toISOString().slice(0, 10) : '',
      Number(d.amount || 0).toFixed(2),
      d.frequency === 'monthly' ? 'Monthly' : 'One-off',
      d.isRenewal ? 'Yes' : 'No',
      d.status,
      d.donorName,
      d.donorEmail,
      d.anonymous ? 'Yes' : 'No',
      d.message,
      d.inMemoryOf,
      d.giftAid?.declared ? 'Yes' : 'No',
      d.giftAid?.fullName,
      d.giftAid?.houseNameOrNumber,
      d.giftAid?.postcode,
      d.stripe?.livemode ? 'No' : 'Yes',
      d.stripe?.paymentIntentId,
      d.stripe?.subscriptionId,
    ])
    const body = [head, ...rows].map((r) => r.map(csv).join(',')).join('\r\n')
    return new Response('﻿' + body, {
      headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="bam-donations-${new Date().toISOString().slice(0, 10)}.csv"` },
    })
  },
}
