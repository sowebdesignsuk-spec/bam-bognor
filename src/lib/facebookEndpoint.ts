import type { Endpoint } from 'payload'
import { isStaffUser } from '../access'
import { londonToUtc, textToRichText } from './datetime'
import { downloadFacebookImage, readFacebookEventFor } from './facebookRead'

/**
 * POST /api/events/facebook-import (BAM staff only)
 * { step: 'read', url, text } → what we could read, for the editor to check
 * { step: 'create', url, text, venue?, organisation?, ... overrides } → creates the event as "Waiting for review"
 */
export const facebookImportEndpoint: Endpoint = {
  path: '/facebook-import',
  method: 'post',
  handler: async (req) => {
    if (!isStaffUser(req.user)) return Response.json({ error: 'BAM staff only' }, { status: 403 })
    const body = (await req.json?.()) ?? {}
    const url = String(body.url ?? '').trim().slice(0, 500)
    const text = String(body.text ?? '').slice(0, 20000)
    const { payload } = req
    const result = await readFacebookEventFor(payload, url, text, { includeDrafts: true })
    if (url && !result.linkOk) return Response.json({ error: 'That doesn’t look like a Facebook event link (facebook.com/events/…).' }, { status: 400 })

    if (body.step !== 'create') return Response.json({ ok: true, result })

    // Editor's choices win over what we read
    const v: Record<string, any> = { ...result.values }
    for (const k of ['title', 'startDate', 'startTime', 'endTime', 'venue', 'organisation', 'newVenueName', 'newVenueAddress', 'priceText', 'bookingUrl', 'description']) if (body[k] !== undefined) v[k] = String(body[k] ?? '')
    if (body.endTime !== undefined && !body.endTime) delete v.endDate
    if (body.priceText) delete v.isFree
    const imageUrl = body.imageUrl !== undefined ? String(body.imageUrl) : result.imageUrl
    const existing = body.existing ? Number(body.existing) : null
    if (!v.title) return Response.json({ error: 'Add the event name.' }, { status: 400 })
    const start = v.startDate ? londonToUtc(v.startDate, v.startTime || '19:30') : null
    if (!start) return Response.json({ error: 'Add the date of the event.' }, { status: 400 })
    let end = v.endTime ? londonToUtc(v.endDate || v.startDate, v.endTime) : null
    // Finishes after midnight
    if (end && end <= start && !v.endDate) end = new Date(end.getTime() + 24 * 60 * 60 * 1000)

    let categories = ((v.categories as string[]) ?? []).map(Number).filter(Boolean)
    if (!categories.length) {
      const fallback = await payload.find({ collection: 'event-categories', where: { name: { equals: 'Community' } }, limit: 1, depth: 0 })
      const any = fallback.docs[0] ?? (await payload.find({ collection: 'event-categories', limit: 1, depth: 0, sort: 'name' })).docs[0]
      if (any) categories = [any.id as number]
    }

    let poster: number | undefined
    let imageNote: string | undefined
    const current: any = existing ? await payload.findByID({ collection: 'events', id: existing, depth: 0, overrideAccess: true }).catch(() => null) : null
    if (imageUrl && (!current?.poster || body.replaceImage)) {
      const img = await downloadFacebookImage(imageUrl)
      if (!img) imageNote = 'The picture couldn’t be downloaded from Facebook. Save it from the event and add it as the Poster.'
      if (img) {
        const media = await payload.create({
          collection: 'media',
          overrideAccess: true,
          data: { alt: `Picture for ${v.title}` },
          file: { data: img.data, mimetype: img.mimetype, name: 'facebook-event.jpg', size: img.data.length },
        })
        poster = media.id as number
      }
    }

    const data = {
      title: String(v.title).slice(0, 120),
        summary: v.summary || undefined,
        description: textToRichText(v.description || v.title) as any,
        poster,
        categories,
        startDateTime: start.toISOString(),
        endDateTime: end && end > start ? end.toISOString() : undefined,
        venue: v.venue ? Number(v.venue) : undefined,
        newVenue: v.venue ? undefined : v.newVenueName ? { name: v.newVenueName, address: v.newVenueAddress } : undefined,
        organisation: v.organisation ? Number(v.organisation) : undefined,
        price: { isFree: v.isFree === 'on', priceText: v.isFree === 'on' ? undefined : v.priceText || undefined },
        bookingUrl: v.bookingUrl || undefined,
        facebookUrl: v.facebookUrl || undefined,
        ageGroup: (v.ageGroup || undefined) as any,
        status: body.publish ? 'published' : 'pending',
      } as any
    if (current) {
      if (!poster) delete data.poster
      const event = await payload.update({ collection: 'events', id: current.id, req, overrideAccess: true, context: { skipNotifications: true }, data })
      return Response.json({ ok: true, id: event.id, updated: true, imageNote })
    }
    const event = await payload.create({ collection: 'events', req, overrideAccess: true, context: { skipNotifications: true }, data })
    return Response.json({ ok: true, id: event.id, imageNote })
  },
}
