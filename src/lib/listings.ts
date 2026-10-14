import type { Access, CollectionAfterChangeHook, CollectionBeforeChangeHook, Field, Payload } from 'payload'
import { isMemberUser, isStaffUser, staffField } from '../access'
import { escapeHtml, getRoutingAddress, layout, sendSafe, siteUrl } from './email'

export type ListingType = 'venue' | 'organisation'
export const LISTING_COLLECTION = { venue: 'venues', organisation: 'organisations' } as const
export const MAX_MANAGERS = 3

/** Whether a member's membership type lets them manage this kind of listing ("Venues only" types can't take on organisations). */
export function tierAllowsListing(tier: any, type: ListingType): boolean {
  const t = tier?.permissions?.listingTypes
  return !t || t === 'both' || t === type
}

/** How many people a member's membership type allows to manage one listing (1–3). */
export function tierManagerLimit(tier: any): number {
  const n = Number(tier?.permissions?.organisationLogins) || 1
  return Math.min(Math.max(n, 1), MAX_MANAGERS)
}

/** The membership type of a member (depth 1), for listing checks. */
export async function memberTier(payload: Payload, memberId: number | string): Promise<any> {
  const m: any = await payload.findByID({ collection: 'members', id: memberId, depth: 1, overrideAccess: true }).catch(() => null)
  return m && typeof m.tier === 'object' ? m.tier : null
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

/** People who manage this listing (set when BAM approves a claim, or by invitation). */
export const managersField: Field = {
  name: 'managers',
  type: 'relationship',
  relationTo: 'members',
  hasMany: true,
  maxRows: MAX_MANAGERS,
  access: { update: staffField },
  admin: {
    position: 'sidebar',
    description: `People who can update this listing from the member area (up to ${MAX_MANAGERS}). Added automatically when you approve a claim; you can also add or remove people here.`,
  },
}

/** Staff can edit anything; members can edit listings they manage (organisations also via the older member → organisations link). */
export const listingUpdateAccess =
  (type: ListingType): Access =>
  async ({ req }) => {
    const { user, payload } = req
    if (isStaffUser(user)) return true
    if (!isMemberUser(user)) return false
    const member: any = await payload.findByID({ collection: 'members', id: user!.id, depth: 0, overrideAccess: true, req })
    if (!member || member.membershipStatus !== 'active') return false
    const legacy = type === 'organisation' ? (member.organisations ?? []).map(idOf) : []
    return { or: [{ managers: { in: [user!.id] } }, ...(legacy.length ? [{ id: { in: legacy } }] : [])] } as any
  }

/**
 * Member edits go live straight away on listings BAM has already approved (published),
 * and stay as drafts on new listings that are still waiting for approval.
 */
export const memberEditStatus: CollectionBeforeChangeHook = ({ req, data, originalDoc, operation }) => {
  if (isMemberUser(req.user) && operation === 'update') {
    data._status = originalDoc?._status === 'published' ? 'published' : 'draft'
    delete data.managers
    delete data.slug
  }
  return data
}

/** Tell BAM when a manager changes their listing (BAM can undo from Versions). */
export const notifyListingEdit =
  (type: ListingType): CollectionAfterChangeHook =>
  async ({ doc, req, operation, context }) => {
    if (operation !== 'update' || !isMemberUser(req.user) || context?.skipNotifications) return doc
    const coll = LISTING_COLLECTION[type]
    await sendSafe(req.payload, {
      to: await getRoutingAddress(req.payload, 'info'),
      subject: `${type === 'venue' ? 'Venue' : 'Organisation'} updated by its manager: ${doc.name}`,
      html: layout(
        'A listing has been updated',
        `<p>${escapeHtml((req.user as any)?.name ?? 'A manager')} updated <strong>${escapeHtml(doc.name)}</strong>. The changes are already on the website.</p>
         <p><a href="${siteUrl()}/admin/collections/${coll}/${doc.id}">Check it</a>. To undo a change, open the listing and use the Versions tab.</p>`,
      ),
    })
    return doc
  }

/** Listings a member manages (both kinds), including drafts waiting for approval. */
export async function getManagedListings(payload: Payload, memberId: number | string) {
  const member: any = await payload.findByID({ collection: 'members', id: memberId, depth: 0, overrideAccess: true })
  const legacy = (member?.organisations ?? []).map(idOf)
  const [venues, orgs] = await Promise.all([
    payload.find({ collection: 'venues', where: { managers: { in: [memberId] } }, depth: 1, limit: 20, overrideAccess: true, draft: true }),
    payload.find({
      collection: 'organisations',
      where: { or: [{ managers: { in: [memberId] } }, ...(legacy.length ? [{ id: { in: legacy } }] : [])] } as any,
      depth: 1,
      limit: 20,
      overrideAccess: true,
      draft: true,
    }),
  ])
  return { venues: venues.docs as any[], organisations: orgs.docs as any[] }
}

export async function canManage(payload: Payload, memberId: number | string, type: ListingType, id: number | string) {
  const { venues, organisations } = await getManagedListings(payload, memberId)
  return (type === 'venue' ? venues : organisations).some((l) => String(l.id) === String(id))
}

/** Adds a member as a manager (up to the limit). Returns false if the listing is full. */
export async function addManager(payload: Payload, type: ListingType, listingId: number | string, memberId: number | string, req?: any) {
  const coll = LISTING_COLLECTION[type]
  const doc: any = await payload.findByID({ collection: coll, id: listingId, depth: 0, overrideAccess: true, draft: true, req })
  const current: (number | string)[] = (doc.managers ?? []).map(idOf)
  if (current.map(String).includes(String(memberId))) return true
  if (current.length >= MAX_MANAGERS) return false
  await payload.update({
    collection: coll,
    id: listingId,
    overrideAccess: true,
    req,
    draft: doc._status === 'draft',
    context: { skipNotifications: true },
    data: { managers: [...current, memberId] } as any,
  })
  return true
}
