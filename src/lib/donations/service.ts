import type { Payload } from 'payload'
import type Stripe from 'stripe'

const toPounds = (pence?: number | null) => Math.round(Number(pence ?? 0)) / 100

async function findDonation(payload: Payload, where: any) {
  const { docs } = await payload.find({ collection: 'donations', where, limit: 1, depth: 0, overrideAccess: true })
  return docs[0] ?? null
}

/**
 * Applies a Stripe webhook event to the Donations collection. Safe to receive the same event
 * more than once (Stripe retries): every step checks what is already recorded.
 */
export async function handleStripeEvent(payload: Payload, event: Stripe.Event): Promise<string> {
  const livemode = event.livemode

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const s = event.data.object as Stripe.Checkout.Session
      if (s.metadata?.kind !== 'donation') return 'ignored: not a donation'
      if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return 'waiting for payment'
      const id = s.metadata?.donationId
      const donation = id ? await payload.findByID({ collection: 'donations', id, depth: 0, overrideAccess: true }).catch(() => null) : null
      if (!donation) return 'no matching donation'
      if (donation.status === 'paid') return 'already paid'
      await payload.update({
        collection: 'donations',
        id: donation.id,
        overrideAccess: true,
        data: {
          status: 'paid',
          paidAt: new Date(event.created * 1000).toISOString(),
          amount: s.amount_total != null ? toPounds(s.amount_total) : donation.amount,
          donorEmail: donation.donorEmail || s.customer_details?.email || undefined,
          donorName: donation.donorName || s.customer_details?.name || undefined,
          subscriptionActive: s.mode === 'subscription' ? true : undefined,
          stripe: {
            ...(donation.stripe ?? {}),
            checkoutSessionId: s.id,
            paymentIntentId: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id,
            subscriptionId: typeof s.subscription === 'string' ? s.subscription : s.subscription?.id,
            invoiceId: typeof s.invoice === 'string' ? s.invoice : s.invoice?.id,
            customerId: typeof s.customer === 'string' ? s.customer : s.customer?.id,
            livemode,
          },
        } as any,
      })
      return 'marked paid'
    }

    case 'checkout.session.async_payment_failed':
    case 'checkout.session.expired': {
      const s = event.data.object as Stripe.Checkout.Session
      if (s.metadata?.kind !== 'donation' || !s.metadata?.donationId) return 'ignored'
      const d = await payload.findByID({ collection: 'donations', id: s.metadata.donationId, depth: 0, overrideAccess: true }).catch(() => null)
      if (!d || d.status !== 'started') return 'nothing to do'
      if (event.type === 'checkout.session.async_payment_failed') {
        await payload.update({ collection: 'donations', id: d.id, overrideAccess: true, data: { status: 'failed' } })
        return 'marked failed'
      }
      return 'expired (left as started)'
    }

    case 'invoice.paid': {
      // Monthly renewals: the first invoice is covered by checkout.session.completed.
      const inv = event.data.object as Stripe.Invoice & { subscription?: string | Stripe.Subscription; parent?: any }
      if (inv.billing_reason !== 'subscription_cycle') return 'ignored: not a renewal'
      const subId =
        (typeof inv.subscription === 'string' ? inv.subscription : inv.subscription?.id) ||
        inv.parent?.subscription_details?.subscription
      if (!subId) return 'no subscription'
      if (await findDonation(payload, { 'stripe.invoiceId': { equals: inv.id } })) return 'already recorded'
      const first = await findDonation(payload, { and: [{ 'stripe.subscriptionId': { equals: subId } }, { isRenewal: { not_equals: true } }] })
      if (!first) return 'no original donation'
      await payload.create({
        collection: 'donations',
        overrideAccess: true,
        data: {
          amount: toPounds(inv.amount_paid),
          frequency: 'monthly',
          status: 'paid',
          isRenewal: true,
          paidAt: new Date(event.created * 1000).toISOString(),
          donorName: first.donorName,
          donorEmail: first.donorEmail,
          anonymous: first.anonymous,
          showOnWall: false, // the wall shows each supporter once, from their first gift
          giftAid: first.giftAid,
          stripe: { subscriptionId: subId, invoiceId: inv.id, customerId: first.stripe?.customerId, livemode },
        } as any,
      })
      return 'renewal recorded'
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      const first = await findDonation(payload, { and: [{ 'stripe.subscriptionId': { equals: sub.id } }, { isRenewal: { not_equals: true } }] })
      if (!first || first.subscriptionActive === false) return 'nothing to do'
      await payload.update({ collection: 'donations', id: first.id, overrideAccess: true, data: { subscriptionActive: false } })
      return 'monthly giving ended'
    }

    case 'charge.refunded': {
      const ch = event.data.object as Stripe.Charge
      if (!ch.refunded) return 'partial refund ignored'
      const pi = typeof ch.payment_intent === 'string' ? ch.payment_intent : ch.payment_intent?.id
      const d = pi ? await findDonation(payload, { 'stripe.paymentIntentId': { equals: pi } }) : null
      if (!d || d.status === 'refunded') return 'nothing to do'
      await payload.update({ collection: 'donations', id: d.id, overrideAccess: true, data: { status: 'refunded' } })
      return 'marked refunded'
    }

    default:
      return 'ignored'
  }
}

/** Total raised for the progress bar: paid donations since the chosen date, plus any offline amount. */
export async function getDonationTotals(payload: Payload, countFrom?: string | null, offline = 0) {
  const from = countFrom ? new Date(countFrom) : new Date(new Date().getFullYear(), 0, 1)
  const { docs } = await payload.find({
    collection: 'donations',
    where: { and: [{ status: { equals: 'paid' } }, { paidAt: { greater_than_equal: from.toISOString() } }] },
    limit: 0,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { amount: true, frequency: true, isRenewal: true },
  })
  const raised = docs.reduce((sum, d: any) => sum + Number(d.amount || 0), 0) + Number(offline || 0)
  const donors = docs.filter((d: any) => !d.isRenewal).length
  const monthly = await payload.count({
    collection: 'donations',
    overrideAccess: true,
    where: { and: [{ frequency: { equals: 'monthly' } }, { isRenewal: { not_equals: true } }, { subscriptionActive: { equals: true } }] },
  })
  return { raised: Math.round(raised * 100) / 100, donors, monthlySupporters: monthly.totalDocs, from }
}

/** First names and messages for the supporters wall (opted in, not anonymous, not hidden). */
export async function getSupporters(payload: Payload, limit = 12) {
  const { docs } = await payload.find({
    collection: 'donations',
    where: {
      and: [
        { status: { equals: 'paid' } },
        { showOnWall: { equals: true } },
        { anonymous: { not_equals: true } },
        { hideFromWall: { not_equals: true } },
        { isRenewal: { not_equals: true } },
      ],
    },
    sort: '-paidAt',
    limit,
    depth: 0,
    overrideAccess: true,
    select: { donorName: true, message: true, inMemoryOf: true, paidAt: true, frequency: true },
  })
  return docs.map((d: any) => ({
    id: d.id,
    name: String(d.donorName || 'A supporter').trim().split(/\s+/)[0],
    message: d.message as string | null,
    inMemoryOf: d.inMemoryOf as string | null,
    monthly: d.frequency === 'monthly',
    paidAt: d.paidAt as string,
  }))
}
