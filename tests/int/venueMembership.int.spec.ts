import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getManagedListings, memberTier, tierAllowsListing, tierManagerLimit } from '@/lib/listings'

/** The "Venue" membership type: manage a venue (only), one login. */
let payload: Payload
const stamp = Date.now()
const ids: Record<string, any> = {}

describe('Venue membership', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    ids.tier = (
      await payload.create({
        collection: 'membership-tiers',
        data: { name: `Venue ${stamp}`, isPaid: false, forVenues: true, permissions: { canSubmitEvents: true, canManageOrganisation: true, listingTypes: 'venue', organisationLogins: 1 } } as any,
      })
    ).id
  })

  afterAll(async () => {
    for (const c of ['membership-applications', 'members', 'venues'] as const) if (ids[c]) await payload.delete({ collection: c, id: ids[c], overrideAccess: true }).catch(() => {})
    await payload.delete({ collection: 'membership-tiers', id: ids.tier, overrideAccess: true }).catch(() => {})
  })

  it('only allows venues, and one person per listing', async () => {
    const tier = await payload.findByID({ collection: 'membership-tiers', id: ids.tier })
    expect(tierAllowsListing(tier, 'venue')).toBe(true)
    expect(tierAllowsListing(tier, 'organisation')).toBe(false)
    expect(tierManagerLimit(tier)).toBe(1)
    // Types without the setting allow both
    expect(tierAllowsListing({ permissions: {} }, 'organisation')).toBe(true)
  })

  it('approving an application creates a draft venue the member manages', async () => {
    const app = await payload.create({
      collection: 'membership-applications',
      context: { skipNotifications: true },
      data: {
        name: 'Vera Venue',
        email: `vera.${stamp}@example.com`,
        requestedTier: ids.tier,
        venueName: `The Test Rooms ${stamp}`,
        venueAddress: '1 Test Street, Bognor Regis',
        venuePostcode: 'PO21 1AA',
        practiceType: 'venue',
        practiceDescription: 'A small venue',
        privacyConsent: true,
        status: 'new',
      } as any,
    })
    ids['membership-applications'] = app.id
    await payload.update({ collection: 'membership-applications', id: app.id, data: { status: 'approved' } as any })
    const done: any = await payload.findByID({ collection: 'membership-applications', id: app.id, depth: 0 })
    ids.members = done.member
    expect(done.member).toBeTruthy()
    const { venues, organisations } = await getManagedListings(payload, done.member)
    expect(organisations).toHaveLength(0)
    expect(venues).toHaveLength(1)
    ids.venues = venues[0].id
    expect(venues[0]).toMatchObject({ name: `The Test Rooms ${stamp}`, _status: 'draft', address: { postcode: 'PO21 1AA' } })
    expect(tierAllowsListing(await memberTier(payload, done.member), 'organisation')).toBe(false)
  })
})
