import Stripe from 'stripe'

let client: Stripe | null = null

/** Stripe client, or null when STRIPE_SECRET_KEY isn't set (the form then shows "coming soon"). */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  if (!client) client = new Stripe(key, { appInfo: { name: 'Bognor Arts & Music website' } })
  return client
}

export const stripeReady = () => Boolean(process.env.STRIPE_SECRET_KEY)
export const stripeTestMode = () => (process.env.STRIPE_SECRET_KEY || '').startsWith('sk_test_')
