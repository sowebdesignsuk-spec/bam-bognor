import type { Payload } from 'payload'
import { textToRichText } from '../lib/datetime'
import list from './data/venue-list-2026-09.json'

type Row = (typeof list)[number]

/** Finds a taxonomy term by name, creating it when BAM hasn't got it yet. */
async function termIds(payload: Payload, collection: 'venue-types' | 'facilities' | 'accessibility-features', names: string[], create: boolean) {
  const ids: number[] = []
  for (const name of names) {
    const found = await payload.find({ collection, where: { name: { equals: name } }, limit: 1, depth: 0, overrideAccess: true })
    if (found.docs[0]) ids.push(found.docs[0].id as number)
    else if (create) ids.push((await payload.create({ collection, data: { name } as any, overrideAccess: true })).id as number)
  }
  return ids
}

/**
 * Imports BAM's September 2026 venue list (spreadsheet plus web research) as DRAFT venues.
 * Safe to run more than once: venues whose name already exists are skipped.
 */
export async function importVenueList(payload: Payload): Promise<{ created: number; skipped: string[] }> {
  let created = 0
  const skipped: string[] = []
  for (const v of list as Row[]) {
    const existing = await payload.find({ collection: 'venues', where: { name: { equals: v.name } }, limit: 1, depth: 0, overrideAccess: true, draft: true })
    if (existing.docs[0]) {
      skipped.push(v.name)
      continue
    }
    await payload.create({
      collection: 'venues',
      draft: true,
      overrideAccess: true,
      context: { skipNotifications: true },
      data: {
        _status: 'draft',
        name: v.name,
        venueType: await termIds(payload, 'venue-types', v.types, true),
        description: v.description ? textToRichText(v.description) : null,
        capacity: v.capacity ?? null,
        address: { line1: v.address.line1 || null, line2: v.address.line2 || null, town: v.address.town || 'Bognor Regis', postcode: v.address.postcode || null },
        area: v.area || null,
        website: v.website || null,
        socials: v.socials,
        contact: { email: v.contact.email || null, phone: v.contact.phone || null },
        facilities: await termIds(payload, 'facilities', v.facilities, false),
        accessibilityFeatures: await termIds(payload, 'accessibility-features', v.access, false),
        performanceFacilities: v.performanceFacilities || null,
        accessibilityNotes: v.accessibilityNotes || null,
        parking: v.parking || null,
        publicTransport: v.publicTransport || null,
        staffNotes: v.staffNotes,
      } as any,
    })
    created++
  }
  return { created, skipped }
}

export const VENUE_LIST_COUNT = list.length
