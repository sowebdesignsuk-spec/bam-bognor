import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { addManager, canManage, getManagedListings } from '@/lib/listings'

/** Claiming and managing venues and organisations. */
let payload: Payload
const stamp = Date.now()
const ids: Record<string, any> = {}
const ctx = { skipNotifications: true }
const asMember = (id: number) => ({ id, collection: 'members' }) as any

describe('Listing claims and managers', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const tier = await payload.create({ collection: 'membership-tiers', data: { name: `Listing ${stamp}`, public: false, isPaid: false, permissions: { canSubmitEvents: true, eventSubmissionLimit: 2, canManageOrganisation: true } } as any })
    ids.tier = tier.id
    for (const k of ['a', 'b', 'c', 'd', 'e']) {
      ids[k] = (await payload.create({ collection: 'members', data: { name: `Person ${k} ${stamp}`, email: `${k}.${stamp}@example.com`, password: 'longpassword123', tier: tier.id, membershipStatus: 'active' } as any })).id
    }
    ids.venue = (await payload.create({ collection: 'venues', context: ctx, data: { name: `Claim Hall ${stamp}`, _status: 'published' } as any })).id
  })
  afterAll(async () => {
    await payload.delete({ collection: 'listing-claims', where: { member: { in: [ids.a, ids.b, ids.c, ids.d, ids.e] } }, overrideAccess: true })
    await payload.delete({ collection: 'venues', where: { name: { like: `${stamp}` } }, overrideAccess: true })
    await payload.delete({ collection: 'members', where: { email: { like: `${stamp}` } }, overrideAccess: true })
    await payload.delete({ collection: 'membership-tiers', id: ids.tier, overrideAccess: true })
  })

  it('does not let a non-manager edit a venue', async () => {
    await expect(payload.update({ collection: 'venues', id: ids.venue, user: asMember(ids.a), overrideAccess: false, data: { name: 'Hacked' } as any })).rejects.toThrow()
  })

  it('approving a claim makes the person a manager', async () => {
    const claim = await payload.create({ collection: 'listing-claims', overrideAccess: true, context: ctx, data: { kind: 'claim', listingType: 'venue', venue: ids.venue, member: ids.a, role: 'Manager', status: 'pending' } as any })
    expect(await canManage(payload, ids.a, 'venue', ids.venue)).toBe(false)
    await payload.update({ collection: 'listing-claims', id: claim.id, overrideAccess: true, data: { status: 'approved' } })
    expect(await canManage(payload, ids.a, 'venue', ids.venue)).toBe(true)
    const mine = await getManagedListings(payload, ids.a)
    expect(mine.venues.map((v) => v.id)).toContain(ids.venue)
  })

  it('lets a manager edit, keeps it live, and blocks changing managers', async () => {
    await payload.update({ collection: 'venues', id: ids.venue, user: asMember(ids.a), overrideAccess: false, data: { name: `Claim Hall ${stamp} (renamed)`, capacity: 120, managers: [ids.b] } as any })
    const v: any = await payload.findByID({ collection: 'venues', id: ids.venue, overrideAccess: true, depth: 0 })
    expect(v.name).toContain('(renamed)')
    expect(v._status).toBe('published')
    expect(v.capacityBand).toBe('m')
    expect(v.managers.map(String)).toEqual([String(ids.a)])
  })

  it('allows up to 3 managers', async () => {
    expect(await addManager(payload, 'venue', ids.venue, ids.b)).toBe(true)
    expect(await addManager(payload, 'venue', ids.venue, ids.c)).toBe(true)
    expect(await addManager(payload, 'venue', ids.venue, ids.d)).toBe(false)
  })

  it('approving a new listing publishes it', async () => {
    const draft = await payload.create({ collection: 'venues', draft: true, context: ctx, overrideAccess: true, data: { name: `New Barn ${stamp}`, managers: [ids.e], _status: 'draft' } as any })
    const pub = await payload.find({ collection: 'venues', where: { id: { equals: draft.id } }, overrideAccess: false })
    expect(pub.totalDocs).toBe(0)
    const claim = await payload.create({ collection: 'listing-claims', overrideAccess: true, context: ctx, data: { kind: 'new', listingType: 'venue', venue: draft.id, member: ids.e, role: 'Owner', status: 'pending' } as any })
    await payload.update({ collection: 'listing-claims', id: claim.id, overrideAccess: true, data: { status: 'approved' } })
    const after = await payload.find({ collection: 'venues', where: { id: { equals: draft.id } }, overrideAccess: false })
    expect(after.totalDocs).toBe(1)
  })

  it('does not let the public create claims directly', async () => {
    await expect(payload.create({ collection: 'listing-claims', overrideAccess: false, data: { kind: 'claim', listingType: 'venue', venue: ids.venue, member: ids.a, status: 'approved' } as any })).rejects.toThrow()
  })
})
