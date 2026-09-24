import config from '@payload-config'
import { getPayload } from 'payload'
import type { Event, Media, Venue } from '@/payload-types'
import { occurrencesBetween } from './recurrence'

export const getPayloadClient = async () => getPayload({ config: await config })

const ukDate = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' })
const ukTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
export const formatDate = (d: string | Date) => ukDate.format(new Date(d))
export const formatTime = (d: string | Date) => ukTime.format(new Date(d))

/** Next occurrence on/after `from` (handles recurring events). */
export function nextOccurrence(ev: Pick<Event, 'startDateTime' | 'recurrence'>, from = new Date()): Date | null {
  const start = new Date(ev.startDateTime)
  if (!ev.recurrence?.frequency || ev.recurrence.frequency === 'none') return start
  const horizon = new Date(from.getTime() + 2 * 365 * 864e5)
  return occurrencesBetween(start, ev.recurrence as any, from, horizon)[0] ?? null
}

/** Published events that haven't finished yet, soonest first (spec s5: past events drop off automatically). */
export async function getUpcomingEvents(opts: {
  limit?: number
  q?: string
  category?: string
  from?: string
  to?: string
  venueId?: number
  organisationId?: number
  featured?: boolean
} = {}) {
  const payload = await getPayloadClient()
  const now = new Date()
  const from = opts.from ? new Date(opts.from) : now
  const and: any[] = [{ status: { equals: 'published' } }, { listUntil: { greater_than_equal: (from > now ? from : now).toISOString() } }]
  if (opts.q) and.push({ or: [{ title: { like: opts.q } }, { summary: { like: opts.q } }] })
  if (opts.category) and.push({ 'categories.slug': { equals: opts.category } })
  if (opts.to) and.push({ startDateTime: { less_than_equal: new Date(`${opts.to}T23:59:59`).toISOString() } })
  if (opts.venueId) and.push({ venue: { equals: opts.venueId } })
  if (opts.organisationId) and.push({ organisation: { equals: opts.organisationId } })
  if (opts.featured) and.push({ featured: { equals: true } })

  const { docs } = await payload.find({
    collection: 'events',
    where: { and },
    sort: 'startDateTime',
    limit: 200,
    depth: 1,
    overrideAccess: false,
  })

  // Order by next actual occurrence so a weekly event shows its next date, not its first.
  return docs
    .map((ev) => ({ ev, next: nextOccurrence(ev, from > now ? from : now) }))
    .filter((x): x is { ev: Event; next: Date } => x.next !== null)
    .sort((a, b) => a.next.getTime() - b.next.getTime())
    .slice(0, opts.limit ?? 200)
}

export const mediaUrl = (m: unknown, size?: 'thumbnail' | 'card' | 'poster' | 'hero' | 'og'): string | null => {
  if (!m || typeof m !== 'object') return null
  const media = m as Media
  return (size && media.sizes?.[size]?.url) || media.url || null
}

export const directionsUrl = (v: Pick<Venue, 'name' | 'address'>) => {
  const parts = [v.name, v.address?.line1, v.address?.line2, v.address?.town, v.address?.postcode].filter(Boolean)
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(parts.join(', '))}`
}

export const formatAddress = (v: Pick<Venue, 'address'>) =>
  [v.address?.line1, v.address?.line2, v.address?.town, v.address?.postcode].filter(Boolean).join(', ')

export const relName = (r: unknown): string | null =>
  r && typeof r === 'object' ? ((r as any).name ?? (r as any).title ?? null) : null
