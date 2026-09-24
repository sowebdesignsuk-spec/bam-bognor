import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * Integration tests for the rules that matter most to BAM:
 * nothing member-submitted goes public without approval, and members stay out of staff areas.
 * Runs against the local Postgres in DATABASE_URL.
 */
let payload: Payload
const stamp = Date.now()
const ids: Record<string, any> = {}

const lexical = (text: string) => ({
  root: {
    type: 'root', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0,
    children: [{ type: 'paragraph', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0, textFormat: 0,
      children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] }],
  },
})

describe('BAM access control & workflows', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const ctx = { skipNotifications: true }

    ids.category = (await payload.create({ collection: 'event-categories', data: { name: `Music ${stamp}` } })).id
    ids.freeTier = (await payload.create({
      collection: 'membership-tiers',
      data: { name: `Friend ${stamp}`, isPaid: false, permissions: { canSubmitEvents: true } },
    })).id
    ids.noSubmitTier = (await payload.create({
      collection: 'membership-tiers',
      data: { name: `Supporter ${stamp}`, isPaid: false, permissions: { canSubmitEvents: false } },
    })).id

    const mk = (n: string, tier: any, membershipStatus: any = 'active') =>
      payload.create({
        collection: 'members',
        context: ctx,
        data: { email: `${n}-${stamp}@test.bam`, password: 'Secret-pass-123', name: n, tier, membershipStatus },
      })
    ids.alice = await mk('alice', ids.freeTier)
    ids.bob = await mk('bob', ids.freeTier)
    ids.carol = await mk('carol', ids.noSubmitTier)
    ids.lapsed = await mk('lapsed', ids.freeTier, 'lapsed')
  })

  afterAll(async () => {
    await payload.delete({ collection: 'events', where: { title: { contains: String(stamp) } }, overrideAccess: true })
    await payload.delete({ collection: 'membership-applications', where: { name: { contains: String(stamp) } }, overrideAccess: true })
    await payload.delete({ collection: 'members', where: { email: { contains: String(stamp) } }, overrideAccess: true })
    await payload.delete({ collection: 'membership-tiers', where: { name: { contains: String(stamp) } }, overrideAccess: true })
    await payload.delete({ collection: 'event-categories', where: { name: { contains: String(stamp) } }, overrideAccess: true })
  })

  const eventData = (title: string) => ({
    title: `${title} ${stamp}`,
    description: lexical('Full event details'),
    categories: [ids.category],
    startDateTime: new Date(Date.now() + 7 * 864e5).toISOString(),
    status: 'published' as const, // members must not be able to self-publish
  })

  it('forces member submissions to "pending" and records the submitter', async () => {
    const user = { ...ids.alice, collection: 'members' }
    const ev = await payload.create({ collection: 'events', data: eventData('Alice gig'), user, overrideAccess: false, context: { skipNotifications: true } })
    ids.aliceEvent = ev
    expect(ev.status).toBe('pending')
    const submitter = typeof ev.submittedBy === 'object' ? ev.submittedBy?.id : ev.submittedBy
    expect(submitter).toBe(ids.alice.id)
  })

  it('hides pending events from the public', async () => {
    const res = await payload.find({ collection: 'events', where: { id: { equals: ids.aliceEvent.id } }, overrideAccess: false })
    expect(res.totalDocs).toBe(0)
  })

  it('lets the submitter see their own pending event but not other members', async () => {
    const own = await payload.find({ collection: 'events', where: { id: { equals: ids.aliceEvent.id } }, user: { ...ids.alice, collection: 'members' }, overrideAccess: false })
    expect(own.totalDocs).toBe(1)
    const other = await payload.find({ collection: 'events', where: { id: { equals: ids.aliceEvent.id } }, user: { ...ids.bob, collection: 'members' }, overrideAccess: false })
    expect(other.totalDocs).toBe(0)
  })

  it('blocks submissions from tiers without permission and from lapsed members', async () => {
    await expect(
      payload.create({ collection: 'events', data: eventData('Carol'), user: { ...ids.carol, collection: 'members' }, overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'events', data: eventData('Lapsed'), user: { ...ids.lapsed, collection: 'members' }, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('stops members editing another member\'s event', async () => {
    await expect(
      payload.update({ collection: 'events', id: ids.aliceEvent.id, data: { title: 'hijacked' }, user: { ...ids.bob, collection: 'members' }, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('publishes once an editor approves, and computes listUntil', async () => {
    const approved = await payload.update({ collection: 'events', id: ids.aliceEvent.id, data: { status: 'published' }, context: { skipNotifications: true } })
    expect(approved.status).toBe('published')
    expect(approved.listUntil).toBeTruthy()
    const pub = await payload.find({ collection: 'events', where: { id: { equals: ids.aliceEvent.id } }, overrideAccess: false })
    expect(pub.totalDocs).toBe(1)
  })

  it('extends listUntil to the last occurrence of a recurring event', async () => {
    const start = new Date(Date.now() + 864e5)
    const until = new Date(Date.now() + 60 * 864e5)
    const ev = await payload.create({
      collection: 'events',
      context: { skipNotifications: true },
      data: { ...eventData('Weekly jam'), startDateTime: start.toISOString(), recurrence: { frequency: 'weekly', until: until.toISOString() } },
    })
    expect(new Date(ev.listUntil!).getTime()).toBeGreaterThan(start.getTime() + 50 * 864e5)
  })

  it('prevents members reading other members or staff records', async () => {
    const res = await payload.find({ collection: 'members', user: { ...ids.alice, collection: 'members' }, overrideAccess: false })
    expect(res.docs.map((d) => d.id)).toEqual([ids.alice.id])
    await expect(payload.find({ collection: 'users', user: { ...ids.alice, collection: 'members' }, overrideAccess: false })).rejects.toThrow()
  })

  it('stops members changing their own tier or status', async () => {
    const updated = await payload.update({
      collection: 'members',
      id: ids.carol.id,
      data: { membershipStatus: 'active', tier: ids.freeTier, name: 'Carol B' },
      user: { ...ids.carol, collection: 'members' },
      overrideAccess: false,
    })
    expect(updated.name).toBe('Carol B')
    const tierId = typeof updated.tier === 'object' ? updated.tier.id : updated.tier
    expect(tierId).toBe(ids.noSubmitTier)
  })

  it('creates a member account when an application is approved', async () => {
    const app = await payload.create({
      collection: 'membership-applications',
      overrideAccess: false, // public form
      data: {
        name: `Dana ${stamp}`,
        email: `dana-${stamp}@test.bam`,
        requestedTier: ids.freeTier,
        practiceType: 'Painter',
        practiceDescription: 'Seascapes',
        privacyConsent: true,
        status: 'approved', // public cannot self-approve
      },
    })
    expect(app.status).toBe('new')

    await payload.update({ collection: 'membership-applications', id: app.id, data: { status: 'approved' } })
    const member = await payload.find({ collection: 'members', where: { email: { equals: `dana-${stamp}@test.bam` } } })
    expect(member.totalDocs).toBe(1)
    expect(member.docs[0].membershipStatus).toBe('active')
  })
})
